import 'dotenv/config';
import http from 'node:http';
import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import { Subject } from 'rxjs';
import { WebSocketServer } from 'ws';
import { compileGraph } from './compiler.js';
import { Graph, Telemetry } from './models.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
const broadcast = (msg) => {
  const text = JSON.stringify(msg);
  for (const c of wss.clients) if (c.readyState === 1) c.send(text);
};

// ---- Rule engine -----------------------------------------------------------
const telemetry$ = new Subject();
const running = new Map(); // graphId -> compiled subscription
const lastAlertAt = new Map();
let activeNodes = new Set();

setInterval(() => {
  if (activeNodes.size) broadcast({ type: 'activity', nodeIds: [...activeNodes] });
  activeNodes = new Set();
}, 250);

function emitAlert(alert) {
  const key = `${alert.graphId}:${alert.nodeId}`;
  const now = Date.now();
  if (now - (lastAlertAt.get(key) ?? 0) < 5000) return; // cool-down so one spike is one alert
  lastAlertAt.set(key, now);
  const payload = { ...alert, at: new Date(now).toISOString() };
  broadcast({ type: 'alert', alert: payload });
  if (alert.webhookUrl) {
    fetch(alert.webhookUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) })
      .catch((e) => console.error('Webhook failed:', e.message));
  }
}

function activate(graph) {
  running.get(String(graph._id))?.unsubscribe();
  running.delete(String(graph._id));
  if (!graph.active) return;
  running.set(String(graph._id), compileGraph(graph, telemetry$, { emitAlert, onActivity: (id) => activeNodes.add(id) }));
}

// ---- REST ------------------------------------------------------------------
app.get('/api/graphs', async (_req, res) => res.json(await Graph.find().sort({ updatedAt: -1 }).lean()));

app.post('/api/graphs', async (req, res) => {
  const { id, name, nodes, edges } = req.body;
  if (!Array.isArray(nodes) || !Array.isArray(edges)) return res.status(400).json({ error: 'nodes and edges must be arrays' });
  const doc = id
    ? await Graph.findByIdAndUpdate(id, { name, nodes, edges, active: true }, { new: true })
    : await Graph.create({ name, nodes, edges });
  try {
    activate(doc);
    res.json(doc);
  } catch (err) {
    res.status(422).json({ error: err.message }); // e.g. loop in graph
  }
});

// High-throughput ingestion: raw driver insertMany keeps the hot path fast.
app.post('/api/ingest', async (req, res) => {
  const items = Array.isArray(req.body) ? req.body : [req.body];
  const docs = [];
  const points = [];
  for (const i of items) {
    const value = Number(i?.value);
    if (!i?.sensorId || !Number.isFinite(value)) continue;
    const ts = i.timestamp ? new Date(i.timestamp) : new Date();
    docs.push({ timestamp: ts, meta: { sensorId: String(i.sensorId) }, value });
    points.push({ sensorId: String(i.sensorId), value, ts: ts.getTime() });
  }
  if (!docs.length) return res.status(400).json({ error: 'Send {sensorId, value} or an array of them.' });
  await Telemetry.collection.insertMany(docs, { ordered: false });
  for (const p of points) telemetry$.next(p);
  broadcast({ type: 'telemetry', points: points.slice(-50) });
  res.status(202).json({ accepted: docs.length });
});

app.get('/api/telemetry/:sensorId', async (req, res) => {
  const since = new Date(Date.now() - (Number(req.query.minutes) || 5) * 60000);
  res.json(await Telemetry.find({ 'meta.sensorId': req.params.sensorId, timestamp: { $gte: since } }).sort({ timestamp: 1 }).limit(2000).lean());
});

// ---- Boot ------------------------------------------------------------------
await mongoose.connect(process.env.MONGO_URI ?? 'mongodb://127.0.0.1:27017/nexusflow');
await Telemetry.init();
for (const g of await Graph.find({ active: true })) {
  try { activate(g); } catch (e) { console.error(`Skipped graph ${g._id}:`, e.message); }
}
const port = process.env.PORT ?? 4000;
server.listen(port, () => console.log(`NexusFlow API on http://localhost:${port}`));

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactFlow, { Background, Controls, MiniMap, addEdge, applyEdgeChanges, applyNodeChanges } from 'reactflow';
import 'reactflow/dist/style.css';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { nodeTypes, palette } from './nodes.jsx';
import { useLive } from './useLive.js';
import './styles/design-system.css';
import './styles/app.css';

const starter = {
  nodes: [
    { id: 'n1', type: 'sensor', position: { x: 20, y: 90 }, data: { sensorId: 'turbine-1' } },
    { id: 'n2', type: 'movingAverage', position: { x: 290, y: 90 }, data: { window: 5 } },
    { id: 'n3', type: 'threshold', position: { x: 560, y: 70 }, data: { operator: '>', value: 75 } },
    { id: 'n4', type: 'alert', position: { x: 830, y: 70 }, data: { message: 'Turbine 1 is running hot', webhookUrl: '' } },
  ],
  edges: [
    { id: 'e1', source: 'n1', target: 'n2' },
    { id: 'e2', source: 'n2', target: 'n3' },
    { id: 'e3', source: 'n3', target: 'n4' },
  ],
};

export default function App() {
  const [nodes, setNodes] = useState(starter.nodes);
  const [edges, setEdges] = useState(starter.edges);
  const [name, setName] = useState('Turbine overheating');
  const [graphId, setGraphId] = useState(null);
  const [status, setStatus] = useState({ tone: 'badge', text: 'Not saved yet' });
  const [live, setLive] = useState(new Set());
  const [series, setSeries] = useState({});
  const [sensor, setSensor] = useState('turbine-1');
  const [alerts, setAlerts] = useState([]);
  const [rf, setRf] = useState(null);
  const clear = useRef();

  const online = useLive({
    onTelemetry: (points) =>
      setSeries((prev) => {
        const next = { ...prev };
        for (const p of points) next[p.sensorId] = [...(next[p.sensorId] ?? []), { t: new Date(p.ts).toLocaleTimeString(), v: p.value }].slice(-120);
        return next;
      }),
    onAlert: (a) => setAlerts((prev) => [a, ...prev].slice(0, 30)),
    onActivity: (ids) => {
      setLive(new Set(ids));
      clearTimeout(clear.current);
      clear.current = setTimeout(() => setLive(new Set()), 700);
    },
  });

  // Load the most recent saved rule, if there is one.
  useEffect(() => {
    fetch('/api/graphs').then((r) => r.json()).then((list) => {
      if (!list[0]) return;
      setGraphId(list[0]._id); setName(list[0].name); setNodes(list[0].nodes); setEdges(list[0].edges);
      setStatus({ tone: 'badge badge--ok', text: 'Rule is live' });
    }).catch(() => {});
  }, []);

  const updateData = useCallback((id, key, value) => {
    setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, data: { ...n.data, [key]: value } } : n)));
    setStatus({ tone: 'badge badge--warn', text: 'Unsaved changes' });
  }, []);

  // `nodes` stays pure JSON (what we serialize). The view adds callbacks and the live glow.
  const viewNodes = useMemo(
    () => nodes.map((n) => ({ ...n, data: { ...n.data, live: live.has(n.id), onChange: (k, v) => updateData(n.id, k, v) } })),
    [nodes, live, updateData]
  );
  const viewEdges = useMemo(
    () => edges.map((e) => ({ ...e, animated: live.has(e.source), className: live.has(e.source) ? 'edge-live' : '' })),
    [edges, live]
  );

  const onDrop = (e) => {
    e.preventDefault();
    const type = e.dataTransfer.getData('application/nexusflow');
    const spec = palette.find((p) => p.type === type);
    if (!spec || !rf) return;
    const position = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY });
    setNodes((ns) => [...ns, { id: `n${Date.now()}`, type, position, data: { ...spec.defaults } }]);
    setStatus({ tone: 'badge badge--warn', text: 'Unsaved changes' });
  };

  const save = async () => {
    setStatus({ tone: 'badge', text: 'Saving…' });
    const res = await fetch('/api/graphs', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: graphId, name, nodes, edges }),
    });
    const body = await res.json();
    if (!res.ok) return setStatus({ tone: 'badge badge--danger', text: body.error });
    setGraphId(body._id);
    setStatus({ tone: 'badge badge--ok', text: 'Rule is live' });
  };

  const data = series[sensor] ?? [];
  const sensors = Object.keys(series);

  return (
    <div className="shell">
      <aside className="rail">
        <div className="brand"><span className="brand__mark">⚡</span>NexusFlow</div>
        <div>
          <p className="rail__title">Drag blocks onto the canvas</p>
          <div className="palette">
            {palette.map((p) => (
              <div key={p.type} className={`palette__item palette__item--${p.kind}`} draggable
                onDragStart={(e) => e.dataTransfer.setData('application/nexusflow', p.type)}>
                <b>{p.title}</b>
                <span>{p.hint}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="rail__hint">Connect blocks from right to left handles. A rule runs as soon as you save it.</p>
      </aside>

      <div className="main">
        <header className="topbar">
          <input className="topbar__name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Rule name" />
          <span className={online ? 'badge badge--ok' : 'badge badge--danger'}><i className="dot" />{online ? 'Receiving data' : 'Disconnected'}</span>
          <span className={status.tone}>{status.text}</span>
          <button className="btn btn--primary" onClick={save}>Save and run rule</button>
        </header>

        <div className="workspace">
          <div className="canvas" onDrop={onDrop} onDragOver={(e) => e.preventDefault()}>
            <ReactFlow nodes={viewNodes} edges={viewEdges} nodeTypes={nodeTypes} onInit={setRf} fitView
              onNodesChange={(c) => setNodes((ns) => applyNodeChanges(c, ns))}
              onEdgesChange={(c) => setEdges((es) => applyEdgeChanges(c, es))}
              onConnect={(c) => { setEdges((es) => addEdge(c, es)); setStatus({ tone: 'badge badge--warn', text: 'Unsaved changes' }); }}
              deleteKeyCode={['Backspace', 'Delete']}>
              <Background gap={20} color="#CBD3E3" />
              <Controls showInteractive={false} />
              <MiniMap pannable zoomable />
            </ReactFlow>
          </div>

          <aside className="side">
            <section className="panel">
              <div className="panel__head">
                <h3>Live readings</h3>
                <select value={sensor} onChange={(e) => setSensor(e.target.value)} style={{ width: 'auto' }} aria-label="Sensor">
                  {(sensors.length ? sensors : [sensor]).map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="panel__body chart">
                {data.length ? (
                  <ResponsiveContainer width="100%" height={190}>
                    <LineChart data={data}>
                      <CartesianGrid stroke="#E6EAF2" vertical={false} />
                      <XAxis dataKey="t" hide />
                      <YAxis width={36} domain={['auto', 'auto']} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line dataKey="v" stroke="#2B59E8" strokeWidth={2} dot={false} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : <p className="empty">No readings yet. Run <code>npm run simulate</code> in the server folder.</p>}
              </div>
            </section>
            <section className="panel feed">
              <div className="panel__head"><h3>Alerts</h3><span className="badge badge--warn">{alerts.length}</span></div>
              <ul>
                {alerts.length === 0 && <li className="empty">Alerts appear here when a rule fires.</li>}
                {alerts.map((a, i) => (
                  <li key={i}>
                    <b>{a.message}</b>
                    <span>{a.point.sensorId} reached {a.point.value.toFixed(1)} at {new Date(a.at).toLocaleTimeString()}</span>
                  </li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}

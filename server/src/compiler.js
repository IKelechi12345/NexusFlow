import { EMPTY, merge } from 'rxjs';
import { filter, map, scan, share, tap } from 'rxjs/operators';

const OPERATORS = {
  '>': (a, b) => a > b,
  '<': (a, b) => a < b,
  '>=': (a, b) => a >= b,
  '<=': (a, b) => a <= b,
  '==': (a, b) => a === b,
};

/**
 * Turns the React Flow JSON graph ({nodes, edges}) into live RxJS streams.
 * Each point flowing through a stream looks like { sensorId, value, ts }.
 * Returns an object with unsubscribe() so the engine can swap rules at runtime.
 */
export function compileGraph(graph, telemetry$, { emitAlert, onActivity }) {
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  const inputs = new Map();
  for (const e of graph.edges) {
    if (!inputs.has(e.target)) inputs.set(e.target, []);
    inputs.get(e.target).push(e.source);
  }
  const hasOutput = new Set(graph.edges.map((e) => e.source));
  const cache = new Map();

  const build = (id, trail = new Set()) => {
    if (cache.has(id)) return cache.get(id);
    if (trail.has(id)) throw new Error('The graph contains a loop. Remove the connection that points backwards.');
    const node = nodes.get(id);
    if (!node) throw new Error(`Missing node ${id}`);

    const nextTrail = new Set(trail).add(id);
    const upstream = (inputs.get(id) ?? []).map((src) => build(src, nextTrail));
    const input$ = upstream.length ? merge(...upstream) : EMPTY;
    const d = node.data ?? {};
    let out$;

    switch (node.type) {
      case 'sensor':
        out$ = telemetry$.pipe(filter((p) => p.sensorId === d.sensorId));
        break;
      case 'movingAverage': {
        const size = Math.max(1, Number(d.window) || 5);
        out$ = input$.pipe(
          scan((state, p) => {
            const win = [...state.win, p.value].slice(-size);
            return { win, point: { ...p, value: win.reduce((a, b) => a + b, 0) / win.length } };
          }, { win: [], point: null }),
          map((s) => s.point)
        );
        break;
      }
      case 'threshold': {
        const test = OPERATORS[d.operator] ?? OPERATORS['>'];
        const limit = Number(d.value);
        out$ = input$.pipe(filter((p) => test(p.value, limit)));
        break;
      }
      case 'alert':
        out$ = input$.pipe(
          tap((p) => emitAlert({ graphId: String(graph._id), nodeId: id, message: d.message || 'Rule triggered', webhookUrl: d.webhookUrl, point: p }))
        );
        break;
      default:
        throw new Error(`Unknown node type "${node.type}"`);
    }

    out$ = out$.pipe(tap(() => onActivity(id)), share());
    cache.set(id, out$);
    return out$;
  };

  // Build every node first so loops and unknown node types are rejected even when no branch ends cleanly.
  graph.nodes.forEach((n) => build(n.id));

  // Subscribe only to the end of each branch; upstream nodes run because downstream pulls from them.
  const sinks = graph.nodes.filter((n) => !hasOutput.has(n.id)).map((n) => build(n.id));
  const subscription = merge(...sinks).subscribe({ error: (err) => console.error('Rule error:', err.message) });
  return { unsubscribe: () => subscription.unsubscribe() };
}

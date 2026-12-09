import { useEffect, useRef, useState } from 'react';

// One WebSocket with automatic reconnect. Handlers are read from a ref so the socket never restarts on re-render.
export function useLive(handlers) {
  const [online, setOnline] = useState(false);
  const ref = useRef(handlers);
  ref.current = handlers;

  useEffect(() => {
    let ws, timer, closed = false;
    const connect = () => {
      const proto = location.protocol === 'https:' ? 'wss' : 'ws';
      ws = new WebSocket(`${proto}://${location.host}/ws`);
      ws.onopen = () => setOnline(true);
      ws.onclose = () => {
        setOnline(false);
        if (!closed) timer = setTimeout(connect, 1500);
      };
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data);
        if (m.type === 'telemetry') ref.current.onTelemetry?.(m.points);
        if (m.type === 'alert') ref.current.onAlert?.(m.alert);
        if (m.type === 'activity') ref.current.onActivity?.(m.nodeIds);
      };
    };
    connect();
    return () => { closed = true; clearTimeout(timer); ws?.close(); };
  }, []);

  return online;
}

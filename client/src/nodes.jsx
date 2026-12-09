import { Handle, Position } from 'reactflow';

// Palette shown in the left rail. `defaults` is the data a new node starts with.
export const palette = [
  { type: 'sensor', title: 'Sensor', hint: 'Live readings from a device', kind: 'data', defaults: { sensorId: 'turbine-1' } },
  { type: 'movingAverage', title: 'Moving average', hint: 'Smooths the last N readings', kind: 'math', defaults: { window: 5 } },
  { type: 'threshold', title: 'Threshold', hint: 'Passes values that match a test', kind: 'math', defaults: { operator: '>', value: 75 } },
  { type: 'alert', title: 'Alert', hint: 'Notifies when a value arrives', kind: 'action', defaults: { message: 'Value out of range', webhookUrl: '' } },
];

function Shell({ title, kind, data, input, output, children }) {
  return (
    <div className={`nf-node nf-node--${kind}${data.live ? ' is-live' : ''}`}>
      {input && <Handle type="target" position={Position.Left} />}
      <header>{title}</header>
      <div className="nf-node__body nodrag">{children}</div>
      {output && <Handle type="source" position={Position.Right} />}
    </div>
  );
}

const Field = ({ label, children }) => (
  <label className="field">
    <span>{label}</span>
    {children}
  </label>
);

export const nodeTypes = {
  sensor: ({ data }) => (
    <Shell title="Sensor" kind="data" data={data} output>
      <Field label="Sensor ID">
        <input value={data.sensorId} onChange={(e) => data.onChange('sensorId', e.target.value)} />
      </Field>
    </Shell>
  ),
  movingAverage: ({ data }) => (
    <Shell title="Moving average" kind="math" data={data} input output>
      <Field label="Window size (readings)">
        <input type="number" min="1" value={data.window} onChange={(e) => data.onChange('window', e.target.value)} />
      </Field>
    </Shell>
  ),
  threshold: ({ data }) => (
    <Shell title="Threshold" kind="math" data={data} input output>
      <Field label="Pass when value is">
        <select value={data.operator} onChange={(e) => data.onChange('operator', e.target.value)}>
          {['>', '>=', '<', '<=', '=='].map((o) => <option key={o}>{o}</option>)}
        </select>
      </Field>
      <Field label="Limit">
        <input type="number" value={data.value} onChange={(e) => data.onChange('value', e.target.value)} />
      </Field>
    </Shell>
  ),
  alert: ({ data }) => (
    <Shell title="Alert" kind="action" data={data} input>
      <Field label="Message">
        <input value={data.message} onChange={(e) => data.onChange('message', e.target.value)} />
      </Field>
      <Field label="Webhook URL (optional)">
        <input placeholder="https://…" value={data.webhookUrl} onChange={(e) => data.onChange('webhookUrl', e.target.value)} />
      </Field>
    </Shell>
  ),
};

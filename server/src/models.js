import mongoose from 'mongoose';

// Native MongoDB time-series collection (requires MongoDB 5.0+).
const telemetrySchema = new mongoose.Schema(
  {
    timestamp: { type: Date, required: true },
    meta: { sensorId: { type: String, required: true } },
    value: { type: Number, required: true },
  },
  {
    timeseries: { timeField: 'timestamp', metaField: 'meta', granularity: 'seconds' },
    expireAfterSeconds: 60 * 60 * 24 * 30,
    autoCreate: true,
    versionKey: false,
  }
);
export const Telemetry = mongoose.model('Telemetry', telemetrySchema);

const graphSchema = new mongoose.Schema(
  { name: { type: String, default: 'Untitled rule' }, nodes: Array, edges: Array, active: { type: Boolean, default: true } },
  { timestamps: true }
);
export const Graph = mongoose.model('Graph', graphSchema);

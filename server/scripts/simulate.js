// Mock hardware. `npm run simulate` sends 2 sensors every 200ms. `npm run burst` pushes ~5,000 points/sec.
const API = process.env.API ?? 'http://localhost:4000/api/ingest';
const burst = process.argv[2] === 'burst';
let t = 0;

const reading = (sensorId, base) => {
  const spike = Math.random() < 0.03 ? 35 : 0;
  return { sensorId, value: +(base + Math.sin(t / 8) * 8 + Math.random() * 3 + spike).toFixed(2) };
};
const send = (body) => fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch((e) => console.error(e.message));

setInterval(() => {
  t++;
  if (burst) send(Array.from({ length: 500 }, (_, i) => reading(`turbine-${(i % 4) + 1}`, 60)));
  else send([reading('turbine-1', 62), reading('turbine-2', 55)]);
}, burst ? 100 : 200);
console.log(burst ? 'Bursting 5,000 points/sec…' : 'Sending mock telemetry…');

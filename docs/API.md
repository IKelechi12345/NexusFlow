

\# NexusFlow API Reference



Base URL: `http://localhost:4000`



WebSocket URL: `ws://localhost:4000/ws`



\## 1. Get All Graphs



\*\*GET\*\* `/api/graphs`



Returns all saved workflow graphs, ordered by most recently updated.



Example response:



```json

\[

&#x20; {

&#x20;   "\_id": "graph\_id",

&#x20;   "name": "Turbine overheating",

&#x20;   "nodes": \[],

&#x20;   "edges": \[],

&#x20;   "active": true

&#x20; }

]

```



\## 2. Create or Update a Graph



\*\*POST\*\* `/api/graphs`



Creates a new workflow or updates an existing one.



Request body:



```json

{

&#x20; "id": "optional\_existing\_graph\_id",

&#x20; "name": "Turbine overheating",

&#x20; "nodes": \[],

&#x20; "edges": \[]

}

```



\- `id` is optional. Include it to update an existing graph.

\- `name` identifies the workflow.

\- `nodes` and `edges` must be arrays.

\- Saved graphs are activated automatically.



Successful response: the saved graph document.



Error responses:

\- `400` — nodes and edges must be arrays.

\- `422` — workflow compilation failed, for example, because of a graph loop.



\## 3. Ingest Telemetry



\*\*POST\*\* `/api/ingest`



Accepts a single sensor reading or an array of readings.



Single reading:



```json

{

&#x20; "sensorId": "turbine-1",

&#x20; "value": 76.5

}

```



Multiple readings:



```json

\[

&#x20; {

&#x20;   "sensorId": "turbine-1",

&#x20;   "value": 76.5

&#x20; },

&#x20; {

&#x20;   "sensorId": "turbine-2",

&#x20;   "value": 62.3

&#x20; }

]

```



Optional field:

\- `timestamp` — reading timestamp. If omitted, the server uses the current time.



Successful response (`202 Accepted`):



```json

{

&#x20; "accepted": 2

}

```



Invalid readings are skipped. If no valid readings remain, the API returns `400 Bad Request`.



Accepted readings are stored in MongoDB, passed to the rule-processing stream, and broadcast to connected WebSocket clients.



\## 4. Get Sensor Telemetry



\*\*GET\*\* `/api/telemetry/:sensorId`



Retrieves historical readings for a specific sensor.



Example:



`GET /api/telemetry/turbine-1`



Optional query parameter:

\- `minutes` — number of minutes of history to retrieve. Defaults to 5.



Example:



`GET /api/telemetry/turbine-1?minutes=30`



Results are sorted by timestamp in ascending order and limited to 2,000 records.



\## 5. WebSocket Connection



\*\*Endpoint:\*\* `/ws`



Connects clients to the live telemetry event stream.



The server broadcasts JSON messages with event types including:



\- `telemetry` — incoming sensor readings.

\- `alert` — generated rule alerts.

\- `activity` — workflow activity updates.



Telemetry broadcasts contain a `points` array with sensor IDs, values, and timestamps.



\## 6. Server Configuration



Configuration is managed through environment variables:



| Variable | Default |

|---|---|

| `PORT` | `4000` |

| `MONGO\_URI` | `mongodb://127.0.0.1:27017/nexusflow` |



\## 7. Database



NexusFlow uses MongoDB for persistent storage.



\- Workflow graphs are stored in the Graph collection.

\- Sensor readings are stored in a MongoDB time-series collection.

\- Telemetry records have a 30-day expiration policy.




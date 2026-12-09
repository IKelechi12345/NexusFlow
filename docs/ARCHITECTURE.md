

\# NexusFlow — System Architecture



\## 1. Overview



NexusFlow is a full-stack IoT telemetry monitoring application. It receives sensor readings, stores telemetry data, evaluates configurable rules, and presents live monitoring information through a web dashboard.



\## 2. Technology Stack



\### Frontend

\- React 18

\- Vite

\- React Flow for visual workflow editing

\- Recharts for telemetry visualization



\### Backend

\- Node.js

\- Express.js

\- MongoDB

\- Mongoose

\- WebSockets



\## 3. High-Level Architecture



```text

IoT Sensors / Simulator

&#x20;         |

&#x20;         v

&#x20;    Express API

&#x20;         |

&#x20;         v

&#x20;  Telemetry Processing

&#x20;         |

&#x20;         +-----------> MongoDB

&#x20;         |

&#x20;         v

&#x20;     Rule Engine

&#x20;         |

&#x20;         v

&#x20;  Alerts / Activity

&#x20;         |

&#x20;         v

&#x20;     WebSocket

&#x20;         |

&#x20;         v

&#x20;  React Dashboard

```



\## 4. Frontend Architecture



The frontend provides the monitoring interface.



Its responsibilities include:



\- Displaying live sensor telemetry.

\- Rendering charts and monitoring information.

\- Providing a visual workflow editor using React Flow.

\- Displaying alerts and activity updates.

\- Communicating with backend API endpoints.

\- Receiving real-time updates through WebSockets.



The frontend development server runs on port `5173`.



\## 5. Backend Architecture



The backend handles application logic and data communication.



Main source files:



\- `server/src/index.js` — Express server, API routes, WebSocket communication and application startup.

\- `server/src/models.js` — MongoDB/Mongoose data models.

\- `server/src/compiler.js` — Workflow and rule-processing logic.

\- `server/scripts/simulate.js` — Sensor telemetry simulator.



The backend runs on port `4000`.



\## 6. Database Architecture



NexusFlow uses MongoDB for persistent storage.



The telemetry model uses a MongoDB time-series collection with:



\- `timestamp` as the time field.

\- `meta` as the metadata field.

\- Seconds-level granularity.

\- A 30-day automatic data expiration policy.



The application also stores workflow graph configurations.



\## 7. API and Real-Time Communication



The backend exposes REST endpoints for:



\- Retrieving workflow graphs.

\- Creating workflow graphs.

\- Ingesting telemetry readings.

\- Retrieving telemetry by sensor ID.



The `/ws` WebSocket endpoint distributes real-time telemetry, alert and activity updates to connected clients.



\## 8. Example Monitoring Workflow



The project includes a turbine monitoring workflow.



\- Sensor: `turbine-1`

\- Processing: Moving average with a window of 5 readings.

\- Condition: Temperature greater than or equal to 75.

\- Action: Generate an overheating alert.



This demonstrates how incoming telemetry can be processed and displayed through the monitoring dashboard.



\## 9. Development Configuration



Frontend: `http://localhost:5173`



Backend: `http://localhost:4000`



MongoDB: `mongodb://127.0.0.1:27017/nexusflow`



The frontend uses the Vite development proxy to communicate with the backend API and WebSocket endpoint.



\## 10. Future Improvements



Potential improvements include:



\- User authentication and role-based access.

\- More workflow processing nodes.

\- Advanced historical analytics.

\- Configurable alert notification channels.

\- Production deployment and performance benchmarking.




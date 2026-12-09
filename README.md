# NexusFlow
## Visual IoT Telemetry Monitoring & Rule Engine

NexusFlow is a full-stack IoT monitoring application that receives sensor telemetry, visualizes live data, processes configurable rules, and generates alerts.

Developed as part of the Infotact Solutions Web Development Internship.

## Features

- Real-time sensor telemetry using WebSockets.
- Visual workflow editor built with React Flow.
- Moving-average processing for sensor readings.
- Configurable threshold-based rule evaluation.
- Automated alert generation.
- Live telemetry charts.
- MongoDB persistence for graphs and telemetry.
- Telemetry simulator for development and testing.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React 18, Vite |
| Workflow editor | React Flow |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| Real-time communication | WebSockets |
| Charts | Recharts |

## Architecture

```text
Sensor / Simulator
       |
       v
  Express API
       |
       +------> MongoDB
       |
       v
 Telemetry Processing
       |
       v
   Rule Engine
       |
       +------> Alerts
       |
       v
   WebSockets
       |
       v
 React Dashboard
       |
       +------> Live Charts
       +------> Visual Workflow Editor

## Project Structure

NexusFlow/
+-- client/             # React frontend
+-- server/             # Node.js backend
¦   +-- scripts/        # Telemetry simulator
+-- .gitignore
+-- README.md

## Getting Started

### Prerequisites

- Node.js and npm
- MongoDB Community Server
- Git

### 1. Clone the repository

    git clone https://github.com/IKelechi12345/NexusFlow.git
    cd NexusFlow

### 2. Configure the backend

    cd server
    npm install

Create a `.env` file using `.env.example` as a reference:

    PORT=4000
    MONGO_URI=mongodb://127.0.0.1:27017/nexusflow

Start the backend:

    npm run dev

### 3. Start the frontend

Open another terminal:

    cd client
    npm install
    npm run dev

Open http://localhost:5173 in your browser.

### 4. Start the telemetry simulator

Open another terminal:

    cd server
    npm run simulate

## API Reference

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/graphs | Retrieve workflow graphs |
| POST | /api/graphs | Save workflow graphs |
| POST | /api/ingest | Submit sensor telemetry |
| GET | /api/telemetry/:sensorId | Retrieve sensor telemetry |

## Example Monitoring Workflow

The demonstration workflow monitors `turbine-1`:

1. The sensor node receives turbine readings.
2. The moving-average node smooths readings using a window of five.
3. The threshold node checks whether the processed value is greater than or equal to 75.
4. The alert node generates an overheating notification when the condition is met.

## Development Validation

The following functionality has been tested during development:

- Backend startup and MongoDB connectivity.
- Telemetry ingestion and retrieval.
- Telemetry persistence in MongoDB.
- Frontend API communication.
- WebSocket connection and live updates.
- Threshold-based alert generation.
- Workflow graph persistence.

Performance benchmarking and production deployment are not claimed as completed.

## Future Improvements

- User authentication and role-based access.
- Additional sensor types and processing nodes.
- Advanced rule combinations.
- Historical telemetry filtering and export.
- Automated test coverage.
- Production deployment and monitoring.

## Author

**Isaac Kelechi**

GitHub: https://github.com/IKelechi12345

---

*NexusFlow — Turning IoT telemetry into actionable insights.*

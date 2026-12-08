# TaskFlow — Microservices Task Management Platform

TaskFlow is a full-stack microservices web application built with **React + TypeScript + Tailwind CSS**, **Golang (Gin + GORM)**, and **PostgreSQL**, designed for local development.

## Architecture Overview

| Component | Port | Database | Responsibilities |
| :--- | :--- | :--- | :--- |
| **React Frontend** | `5173` | — | Interactive Dashboard, Projects, Tasks, and Kanban Board |
| **API Gateway** | `8080` | — | Single public entry point (`/api`), CORS, timeouts, routing, dashboard aggregation |
| **Task Service** | `8081` | `task_db` | Task CRUD, status/priority updates, pagination/filtering, project validation via HTTP |
| **Project Service** | `8082` | `project_db` | Project CRUD, archiving, project validation & statistics |

---

## Prerequisites

- **Go** (1.24+)
- **Node.js** (18+) and **npm**
- **PostgreSQL** (running on `localhost:5432`)
- **Git**

---

## 1. Database Setup

Create two separate databases in your local PostgreSQL instance (`task_db` and `project_db`):

```sql
CREATE DATABASE project_db;
CREATE DATABASE task_db;
```

> **Note:** Both services run GORM `AutoMigrate` and idempotent seed data automatically on startup. SQL schema reference files are also included in:
> - `services/project-service/migrations/001_create_projects_table.sql`
> - `services/task-service/migrations/001_create_tasks_table.sql`

---

## 2. Environment Configuration

Copy the `.env.example` file to `.env` in each component directory and adjust credentials if needed:

- `services/project-service/.env.example` -> `services/project-service/.env`
- `services/task-service/.env.example` -> `services/task-service/.env`
- `services/api-gateway/.env.example` -> `services/api-gateway/.env`
- `frontend/.env.example` -> `frontend/.env`

---

## 3. Running Backend Services Independently

Open separate terminals for each service:

### Terminal 1 — Project Service (`:8082`)
```bash
cd services/project-service
go mod tidy
go run ./cmd/main.go
```

### Terminal 2 — Task Service (`:8081`)
```bash
cd services/task-service
go mod tidy
go run ./cmd/main.go
```

### Terminal 3 — API Gateway (`:8080`)
```bash
cd services/api-gateway
go mod tidy
go run ./cmd/main.go
```

---

## 4. Running the React Frontend (`:5173`)

### Terminal 4 — Frontend
```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 5. Running Automated Tests

Run unit and API tests for each Go service:

```bash
cd services/project-service && go test -v ./...
cd services/task-service && go test -v ./...
cd services/api-gateway && go test -v ./...
```

Build the frontend to verify TypeScript types and Vite bundle:

```bash
cd frontend && npm run build
```

---

## 6. Testing Endpoints

With all services running, you can test the API Gateway directly:

```bash
# Health check
curl http://localhost:8080/health

# Aggregated dashboard stats
curl http://localhost:8080/api/dashboard/stats

# List projects
curl http://localhost:8080/api/projects

# List tasks with filtering & pagination
curl "http://localhost:8080/api/tasks?status=Todo&page=1&limit=10"
```

See [docs/api/README.md](docs/api/README.md) for full endpoint documentation.

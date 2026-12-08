PRODUCT REQUIREMENTS DOCUMENT (PRD)
TaskFlow — Microservices Task Management Platform
Version: 2.1
Date: 8 December 2026
Project Type: Full-Stack Microservices Web Application
Development Scope: Local Development Only

1. Project Overview
   1.1 Product Description
   TaskFlow is a web-based task management application that allows users to manage projects and tasks through an interactive dashboard. The application uses a microservices architecture in which each service has its own business responsibilities and data ownership. The frontend communicates with the backend through an API Gateway.
   1.2 Objectives

- Build a functional full-stack web application.
- Implement the backend using Golang and a microservices architecture.
- Use REST APIs for frontend-to-backend and service-to-service communication.
- Separate service responsibilities and database ownership.
- Ensure that all application components can be run and tested locally.
- Produce well-structured, maintainable source code.
  1.3 Target Users
  Individuals who need a simple platform to manage projects, tasks, and day-to-day work activities.

2. Technology Stack
   Component Technology
   Frontend React.js + TypeScript
   Build Tool Vite
   Styling Tailwind CSS
   Backend Language Golang
   Backend Framework Gin
   API Architecture REST API
   API Gateway Golang + Gin
   Database PostgreSQL
   Database Access GORM
   Service Communication HTTP/JSON
   Frontend HTTP Client Axios

Use stable dependency versions that are compatible with one another. 3. Microservices Architecture
TaskFlow consists of one frontend and three backend components.
3.1 API Gateway
Local Port: 8080
Database: No dedicated database.

Responsibilities:

- Serve as the frontend's single public API entry point.
- Receive requests and forward them to the appropriate service.
- Handle API routing, CORS, timeouts, and error responses.
- Aggregate data from the Project Service and Task Service for the dashboard.
  3.2 Task Service
  Local Port: 8081
  Database: task_db

Responsibilities:

- Create, read, update, and delete tasks.
- Update task status and priority.
- Provide task statistics and recently created tasks.
- Validate project references through the Project Service.
  Task attributes:
  Attribute Description
  id UUID
  projectId UUID reference to a project managed by the Project Service
  title Task title
  description Task description
  status Todo, In Progress, or Done
  priority Low, Medium, or High
  dueDate Task deadline
  createdAt Creation timestamp
  updatedAt Last update timestamp

  3.3 Project Service
  Local Port: 8082
  Database: project_db

Responsibilities:

- Create, read, update, and archive projects.
- Provide project details and statistics.
- Validate whether a project exists and is active.
  Project attributes:
  Attribute Description
  id UUID
  name Project name
  description Project description
  status Active or Archived
  color Project display color
  createdAt Creation timestamp
  updatedAt Last update timestamp

  3.4 Service Communication and Data Ownership

- Services communicate using HTTP REST with JSON payloads.
- The API Gateway calls the Task Service and Project Service.
- The Task Service may call the Project Service to validate a projectId.
- The Task Service exclusively owns and manages task_db.
- The Project Service exclusively owns and manages project_db.
- Do not use cross-database foreign keys or directly access another service's database.
- The Task Service stores projectId as a UUID reference.
- Do not introduce a message broker in the first version.
- Each service must be independently runnable.
  Main request flow:
  User -> React Frontend -> API Gateway
  | |
  v v
  Task Service Project Service
  | |
  v v
  task_db project_db
  |
  Task Service --HTTP--> Project Service
  3.5 Local Components and Ports
  Component Port
  React Frontend 5173
  API Gateway 8080
  Task Service 8081
  Project Service 8082
  PostgreSQL 5432

For local development, a single PostgreSQL instance may host two separate databases (task_db and project_db). Data ownership and access must still remain separated by service. 4. Functional Requirements
4.1 Dashboard
The dashboard must display:

- Total number of projects.
- Total number of tasks.
- Number of Todo, In Progress, and Done tasks.
- Task statistics by priority.
- Recently created tasks.
- Active projects.
- Task completion percentage.
  Dashboard data must be provided by the API Gateway, which aggregates responses from both backend services.
  4.2 Project Management
  Users must be able to:
- Create projects.
- View all projects and individual project details.
- Edit project names, descriptions, and colors.
- Archive projects.
- View tasks associated with a project.
  Project statuses are Active and Archived. Archived projects cannot receive new tasks, but their existing tasks must remain viewable.
  4.3 Task Management
  Users must be able to:
- Create, view, edit, and delete tasks.
- Change task status and priority.
- Set task deadlines.
- Associate tasks with projects.
  Task statuses are Todo, In Progress, and Done. Task priorities are Low, Medium, and High.
  4.4 Kanban Board
  Provide three columns: Todo, In Progress, and Done. Users must be able to move task cards between columns using drag and drop. Status changes must be persisted through the Task Service. The UI must display loading and error states while a change is being processed or if it fails.
  4.5 Search and Filtering
  Users must be able to search tasks by title, filter by project/status/priority, and sort by deadline or creation date. List endpoints must support pagination.

5. Frontend Requirements
   5.1 Pages

- Dashboard: overview statistics, recent tasks, project overview, completion chart, and priority summary.
- Projects: project list, create/edit project, archive project, and project details.
- Tasks: task list, create/edit/delete task, task details, search, and filtering.
- Kanban Board: Todo, In Progress, and Done columns with draggable task cards.
  5.2 UI/UX Guidelines
- Use a modern, clean, professional, and responsive design.
- Include sidebar navigation and a top navigation bar.
- Provide summary cards and a Kanban board.
- Use modals for creating/editing records and confirmation dialogs before deletion.
- Provide toast notifications.
- Include loading, empty, and error states.
- Keep UI components and colors consistent.

6. API Requirements
   6.1 Public API via API Gateway
   Base URL: http://localhost:8080/api

Dashboard
Method Endpoint Description
GET /dashboard/stats Aggregated dashboard statistics

Projects
Method Endpoint Description
GET /projects Get all projects
GET /projects/:id Get project details
POST /projects Create a project
PUT /projects/:id Update a project
DELETE /projects/:id Archive a project

Tasks
Method Endpoint Description
GET /tasks Get tasks (with pagination and filtering)
GET /tasks/:id Get task details
POST /tasks Create a task
PUT /tasks/:id Update a task
PATCH /tasks/:id/status Update task status
DELETE /tasks/:id Delete a task

6.2 Internal Service APIs
Project Service:

- GET /internal/projects/:id/validate — validate project existence and status.
  Task Service:
- GET /internal/tasks/stats — return task statistics.
- GET /internal/tasks/recent — return recently created tasks.
  Internal endpoints are not exposed as frontend navigation features. The API Gateway is the public entry point.
  6.3 API Standards
- Use JSON for requests and responses.
- Return appropriate HTTP status codes.
- Validate all input.
- Use consistent response and error formats.
- Apply timeouts to all inter-service communication.
- Return clear error responses when a service is unavailable.
  Example successful response:
  {
  "success": true,
  "data": {},
  "message": "Request successful"
  }
  Example error response:
  {
  "success": false,
  "data": null,
  "message": "Resource not found"
  }

7. Database Requirements
   7.1 Project Database — project_db
   Column Type
   id UUID, primary key
   name VARCHAR(255), not null
   description TEXT, nullable
   status VARCHAR(30), not null
   color VARCHAR(30), nullable
   created_at TIMESTAMP, not null
   updated_at TIMESTAMP, not null

7.2 Task Database — task_db
Column Type
id UUID, primary key
project_id UUID reference, not null
title VARCHAR(255), not null
description TEXT, nullable
status VARCHAR(30), not null
priority VARCHAR(30), not null
due_date TIMESTAMP, nullable
created_at TIMESTAMP, not null
updated_at TIMESTAMP, not null

7.3 Database Rules

- Use GORM for database operations.
- Each service must manage its own database schema and migrations.
- Provide database migrations and seed data.
- Use environment variables for database connection settings.
- Do not share direct database access between services.
- Validate project references through the Project Service API.

8. Local Development Requirements
   8.1 Prerequisites

- Go.
- Node.js and npm.
- PostgreSQL.
- Git.
  8.2 Environment Variables
  API Gateway:
- PORT
- TASK_SERVICE_URL
- PROJECT_SERVICE_URL
- FRONTEND_URL
  Task Service:
- PORT
- DATABASE_URL
- PROJECT_SERVICE_URL
  Project Service:
- PORT
- DATABASE_URL
  Frontend:
- VITE_API_URL
  Provide an .env.example file for each component that requires configuration. Do not commit real credentials.
  8.3 Local Execution
  The README must explain how to:
- Install frontend and Go dependencies.
- Create the task_db and project_db databases.
- Run database migrations and seed data.
- Run the Project Service, Task Service, and API Gateway independently.
- Run the frontend.
- Test endpoints using a browser or HTTP client.
  Each service must have clear development commands and instructions.

9. Testing Requirements
   9.1 Unit Testing
   Each backend service must include unit tests for business logic, input validation, repository/service operations, and error handling.
   9.2 API Testing
   Test Project CRUD, Task CRUD, task status updates, dashboard aggregation, and internal service communication.
   9.3 Integration Testing
   Verify that the frontend can communicate with the API Gateway; the Gateway can forward requests; each service can access its own database; the Task Service can validate projects through the Project Service; and database operations work correctly.
10. Expected Project Structure
    taskflow/
    ├── frontend/
    │ ├── src/
    │ │ ├── components/
    │ │ ├── pages/
    │ │ ├── layouts/
    │ │ ├── services/
    │ │ └── hooks/
    │ ├── package.json
    │ └── vite.config.ts
    ├── services/
    │ ├── api-gateway/
    │ │ ├── cmd/main.go
    │ │ ├── internal/
    │ │ │ ├── handlers/
    │ │ │ ├── middleware/
    │ │ │ ├── routes/
    │ │ │ ├── clients/
    │ │ │ └── config/
    │ │ ├── go.mod
    │ │ └── go.sum
    │ ├── task-service/
    │ │ ├── cmd/main.go
    │ │ ├── internal/
    │ │ │ ├── handlers/
    │ │ │ ├── services/
    │ │ │ ├── repositories/
    │ │ │ ├── models/
    │ │ │ ├── clients/
    │ │ │ └── config/
    │ │ ├── migrations/
    │ │ ├── tests/
    │ │ ├── go.mod
    │ │ └── go.sum
    │ └── project-service/
    │ ├── cmd/main.go
    │ ├── internal/
    │ │ ├── handlers/
    │ │ ├── services/
    │ │ ├── repositories/
    │ │ ├── models/
    │ │ └── config/
    │ ├── migrations/
    │ ├── tests/
    │ ├── go.mod
    │ └── go.sum
    ├── docs/api/
    ├── .gitignore
    ├── .env.example
    └── README.md
    The structure may be adjusted as long as service boundaries and responsibilities remain clear.
11. Non-Functional Requirements
    Maintainability

- Each service must have a clear code structure and configuration.
- Separate HTTP handlers, business logic, and repository layers.
- Avoid direct dependencies on another service's database.
  Reliability
- Handle service failures gracefully.
- The Gateway must return informative errors when a service is unavailable.
- Each service must handle database connection failures.
- Apply timeouts to inter-service communication.
- Avoid unhandled panics in the request lifecycle.
  Security
- Do not hardcode credentials.
- Use environment variables.
- Validate all input.
- Do not expose databases unnecessarily.
- Do not leak internal details in error responses.

12. Out of Scope
    Development is limited to an application that runs locally. The following items are not part of the AI Developer's scope:

- Docker and Docker Compose.
- Containerization.
- GitHub Actions and CI/CD.
- Container registries.
- Kubernetes.
- VPS configuration and deployment.
- Prometheus, Grafana, Node Exporter, and cAdvisor.
- Infrastructure monitoring and alerting.

13. Acceptance Criteria

- [ ] React frontend runs locally.
- [ ] API Gateway runs locally.
- [ ] Task Service runs locally.
- [ ] Project Service runs locally.
- [ ] All backend services are implemented in Golang.
- [ ] Project Service connects to project_db.
- [ ] Task Service connects to task_db.
- [ ] The Gateway successfully forwards requests.
- [ ] Inter-service communication works.
- [ ] The dashboard displays aggregated data.
- [ ] Project CRUD operations work.
- [ ] Task CRUD operations work.
- [ ] The Kanban Board works.
- [ ] Search and filtering work.
- [ ] Database migrations and seed data run successfully.
- [ ] Automated tests pass.
- [ ] A usable README is provided.

14. Development Deliverables
    The AI Developer must deliver:
1. React frontend source code.
1. Go API Gateway source code.
1. Go Task Service source code.
1. Go Project Service source code.
1. PostgreSQL schemas and migrations for each service.
1. Seed data.
1. API documentation.
1. Unit and integration tests.
1. .env.example files.
1. A README explaining how to install and run all components locally.
1. Instructions for the AI Software Developer
   Act as a Senior Software Engineer experienced in Golang, microservices architecture, React, and PostgreSQL. Build TaskFlow according to this PRD.

Requirements:

1. Use Golang for all backend services.
2. Implement the API Gateway using Golang and Gin.
3. Implement the Task Service and Project Service as separate services.
4. Give each service clear business responsibilities and ownership of its own database.
5. Use REST APIs for inter-service communication.
6. Use React and TypeScript for the frontend.
7. Ensure that all application features work locally.
8. Provide migrations, seed data, and automated tests.
9. Document all API endpoints.
10. Provide complete instructions for running each component locally.
11. Do not create infrastructure or deployment configurations.
12. Do not create Dockerfiles, Docker Compose files, GitHub Actions workflows, Kubernetes manifests, or monitoring configurations.
    Final Deliverable: A fully functional TaskFlow Microservices Web Application that runs entirely in a local environment using React, Golang, Gin, and PostgreSQL.

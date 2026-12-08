# TaskFlow API Documentation

All public endpoints are served through the **API Gateway** at:
`http://localhost:8080/api`

Every endpoint returns a consistent JSON envelope:

**Success Response**
```json
{
  "success": true,
  "data": {},
  "message": "Request successful"
}
```

**Error Response**
```json
{
  "success": false,
  "data": null,
  "message": "Resource not found"
}
```

---

## 1. Dashboard

### `GET /api/dashboard/stats`
Aggregates project statistics, active projects, task statistics, priority distribution, and recently created tasks from both backend services.

**Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "totalProjects": 4,
    "activeProjectsCount": 3,
    "archivedProjects": 1,
    "totalTasks": 8,
    "todoCount": 3,
    "inProgressCount": 2,
    "doneCount": 3,
    "completionPercentage": 37.5,
    "priorityStats": {
      "Low": 2,
      "Medium": 3,
      "High": 3
    },
    "recentTasks": [],
    "activeProjects": []
  },
  "message": "Dashboard statistics retrieved successfully"
}
```

---

## 2. Projects

### `GET /api/projects`
Query parameters:
- `status` (optional): `Active` | `Archived`
- `search` (optional): case-insensitive project name search

### `GET /api/projects/:id`
Returns project details by UUID.

### `POST /api/projects`
Creates a new project.
```json
{
  "name": "New Project",
  "description": "Optional description",
  "color": "#3B82F6"
}
```

### `PUT /api/projects/:id`
Updates project name, description, color, or status (`Active` | `Archived`).

### `DELETE /api/projects/:id`
Archives a project by setting its status to `Archived`. Existing tasks remain viewable, but new tasks cannot be assigned to it.

---

## 3. Tasks

### `GET /api/tasks`
Query parameters:
- `search` (optional): search by task title
- `projectId` (optional): filter by project UUID
- `status` (optional): `Todo` | `In Progress` | `Done`
- `priority` (optional): `Low` | `Medium` | `High`
- `sortBy` (optional): `createdAt` (default) | `dueDate`
- `sortOrder` (optional): `desc` (default) | `asc`
- `page` (optional): page number (default `1`)
- `limit` (optional): items per page (default `20`, max `100`)

### `GET /api/tasks/:id`
Returns task details by UUID.

### `POST /api/tasks`
Creates a new task. The Task Service validates `projectId` against the Project Service and rejects requests for non-existent or archived projects.
```json
{
  "projectId": "11111111-1111-1111-1111-111111111111",
  "title": "Implement feature",
  "description": "Optional details",
  "status": "Todo",
  "priority": "High",
  "dueDate": "2026-12-15T12:00:00Z"
}
```

### `PUT /api/tasks/:id`
Updates task fields. If `projectId` is changed, validates the new project via the Project Service.

### `PATCH /api/tasks/:id/status`
Updates only the task status (`Todo`, `In Progress`, or `Done`). Used by the Kanban board.
```json
{
  "status": "In Progress"
}
```

### `DELETE /api/tasks/:id`
Permanently deletes a task.

---

## 4. Internal Service APIs (Not Exposed Publicly)

### Project Service (`http://localhost:8082`)
- `GET /internal/projects/:id/validate` — validates project existence and `Active` status.
- `GET /internal/projects/stats` — returns total, active, and archived project counts.

### Task Service (`http://localhost:8081`)
- `GET /internal/tasks/stats` — returns status counts, priority counts, and completion percentage.
- `GET /internal/tasks/recent?limit=5` — returns recently created tasks.

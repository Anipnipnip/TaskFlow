package tests

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"taskflow/task-service/internal/clients"
	"taskflow/task-service/internal/handlers"
	"taskflow/task-service/internal/models"
	"taskflow/task-service/internal/repositories"
	"taskflow/task-service/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/glebarez/sqlite"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type mockProjectClient struct {
	projects map[uuid.UUID]clients.ProjectValidationResponse
}

func (m *mockProjectClient) ValidateProject(_ context.Context, projectID uuid.UUID) (*clients.ProjectValidationResponse, error) {
	if res, ok := m.projects[projectID]; ok {
		return &res, nil
	}
	return &clients.ProjectValidationResponse{Valid: false, Exists: false, Active: false}, nil
}

func setupTestRouter(t *testing.T, activeID, archivedID uuid.UUID) *gin.Engine {
	t.Helper()
	gin.SetMode(gin.TestMode)

	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{})
	if err != nil {
		t.Fatalf("failed to open sqlite: %v", err)
	}
	if err := db.AutoMigrate(&models.Task{}); err != nil {
		t.Fatalf("failed to migrate: %v", err)
	}

	mockClient := &mockProjectClient{
		projects: map[uuid.UUID]clients.ProjectValidationResponse{
			activeID:   {Valid: true, Exists: true, Active: true},
			archivedID: {Valid: false, Exists: true, Active: false},
		},
	}

	repo := repositories.NewTaskRepository(db)
	svc := services.NewTaskService(repo, mockClient)
	handler := handlers.NewTaskHandler(svc)

	router := gin.New()
	handler.RegisterRoutes(router)
	return router
}

type apiEnvelope struct {
	Success bool            `json:"success"`
	Data    json.RawMessage `json:"data"`
	Message string          `json:"message"`
}

func TestTaskCRUDAndProjectValidation(t *testing.T) {
	activeProjectID := uuid.New()
	archivedProjectID := uuid.New()
	router := setupTestRouter(t, activeProjectID, archivedProjectID)

	// 1. Create Task in active project
	body := `{"projectId":"` + activeProjectID.String() + `","title":"Build API","priority":"High","status":"Todo"}`
	req := httptest.NewRequest(http.MethodPost, "/tasks", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created, got %d: %s", w.Code, w.Body.String())
	}

	var env apiEnvelope
	_ = json.Unmarshal(w.Body.Bytes(), &env)
	var created models.Task
	_ = json.Unmarshal(env.Data, &created)
	if created.Title != "Build API" || created.Status != models.TaskStatusTodo {
		t.Fatalf("unexpected task: %+v", created)
	}

	// 2. Reject creating task in archived project
	archivedBody := `{"projectId":"` + archivedProjectID.String() + `","title":"Should Fail"}`
	req = httptest.NewRequest(http.MethodPost, "/tasks", bytes.NewBufferString(archivedBody))
	req.Header.Set("Content-Type", "application/json")
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 Bad Request for archived project, got %d", w.Code)
	}

	// 3. Update Task Status via PATCH
	req = httptest.NewRequest(http.MethodPatch, "/tasks/"+created.ID.String()+"/status", bytes.NewBufferString(`{"status":"In Progress"}`))
	req.Header.Set("Content-Type", "application/json")
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 OK, got %d", w.Code)
	}

	// 4. Stats endpoint
	req = httptest.NewRequest(http.MethodGet, "/internal/tasks/stats", nil)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 OK, got %d", w.Code)
	}
	_ = json.Unmarshal(w.Body.Bytes(), &env)
	var stats repositories.TaskStats
	_ = json.Unmarshal(env.Data, &stats)
	if stats.Total != 1 || stats.InProgressCount != 1 {
		t.Fatalf("unexpected stats: %+v", stats)
	}

	// 5. Delete task
	req = httptest.NewRequest(http.MethodDelete, "/tasks/"+created.ID.String(), nil)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 OK, got %d", w.Code)
	}
}

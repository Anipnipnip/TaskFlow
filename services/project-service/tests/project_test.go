package tests

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"taskflow/project-service/internal/handlers"
	"taskflow/project-service/internal/models"
	"taskflow/project-service/internal/repositories"
	"taskflow/project-service/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/glebarez/sqlite"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

func setupTestRouter(t *testing.T) (*gin.Engine, *gorm.DB) {
	t.Helper()
	gin.SetMode(gin.TestMode)

	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{})
	if err != nil {
		t.Fatalf("failed to open in-memory sqlite: %v", err)
	}
	if err := db.AutoMigrate(&models.Project{}); err != nil {
		t.Fatalf("failed to migrate: %v", err)
	}

	repo := repositories.NewProjectRepository(db)
	svc := services.NewProjectService(repo)
	handler := handlers.NewProjectHandler(svc)

	router := gin.New()
	handler.RegisterRoutes(router)
	return router, db
}

type apiEnvelope struct {
	Success bool            `json:"success"`
	Data    json.RawMessage `json:"data"`
	Message string          `json:"message"`
}

func TestProjectCRUDAndValidation(t *testing.T) {
	router, _ := setupTestRouter(t)

	// 1. Create Project
	createBody := `{"name":"Alpha Project","description":"First test project","color":"#3B82F6"}`
	req := httptest.NewRequest(http.MethodPost, "/projects", bytes.NewBufferString(createBody))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created, got %d: %s", w.Code, w.Body.String())
	}

	var env apiEnvelope
	if err := json.Unmarshal(w.Body.Bytes(), &env); err != nil {
		t.Fatalf("invalid json: %v", err)
	}
	if !env.Success {
		t.Fatalf("expected success=true")
	}

	var created models.Project
	if err := json.Unmarshal(env.Data, &created); err != nil {
		t.Fatalf("failed to unmarshal project: %v", err)
	}
	if created.Name != "Alpha Project" || created.Status != models.ProjectStatusActive {
		t.Fatalf("unexpected project: %+v", created)
	}

	// 2. Validate Active Project
	req = httptest.NewRequest(http.MethodGet, "/internal/projects/"+created.ID.String()+"/validate", nil)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 OK, got %d", w.Code)
	}
	var valEnv apiEnvelope
	_ = json.Unmarshal(w.Body.Bytes(), &valEnv)
	var valRes services.ProjectValidationResult
	_ = json.Unmarshal(valEnv.Data, &valRes)
	if !valRes.Valid || !valRes.Exists || !valRes.Active {
		t.Fatalf("expected valid active project, got %+v", valRes)
	}

	// 3. Update Project
	updateBody := `{"name":"Alpha Updated","color":"#EF4444"}`
	req = httptest.NewRequest(http.MethodPut, "/projects/"+created.ID.String(), bytes.NewBufferString(updateBody))
	req.Header.Set("Content-Type", "application/json")
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 OK, got %d", w.Code)
	}

	// 4. Archive Project (DELETE)
	req = httptest.NewRequest(http.MethodDelete, "/projects/"+created.ID.String(), nil)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 OK, got %d", w.Code)
	}

	// 5. Validate Archived Project -> valid=false, exists=true, active=false
	req = httptest.NewRequest(http.MethodGet, "/internal/projects/"+created.ID.String()+"/validate", nil)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	_ = json.Unmarshal(w.Body.Bytes(), &valEnv)
	_ = json.Unmarshal(valEnv.Data, &valRes)
	if valRes.Valid || !valRes.Exists || valRes.Active {
		t.Fatalf("expected archived project to be invalid for new tasks, got %+v", valRes)
	}
}

func TestProjectValidationErrors(t *testing.T) {
	router, _ := setupTestRouter(t)

	// Empty name
	req := httptest.NewRequest(http.MethodPost, "/projects", bytes.NewBufferString(`{"name":"   "}`))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 Bad Request, got %d", w.Code)
	}

	// Not found
	req = httptest.NewRequest(http.MethodGet, "/projects/"+uuid.New().String(), nil)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404 Not Found, got %d", w.Code)
	}
}

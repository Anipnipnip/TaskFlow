package tests

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"taskflow/api-gateway/internal/clients"
	"taskflow/api-gateway/internal/handlers"
	"taskflow/api-gateway/internal/routes"

	"github.com/gin-gonic/gin"
)

func TestDashboardAggregationAndProxy(t *testing.T) {
	gin.SetMode(gin.TestMode)

	mockProjectServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch r.URL.Path {
		case "/internal/projects/stats":
			_, _ = w.Write([]byte(`{"success":true,"data":{"total":4,"active":3,"archived":1},"message":"ok"}`))
		case "/projects":
			_, _ = w.Write([]byte(`{"success":true,"data":[{"id":"11111111-1111-1111-1111-111111111111","name":"TaskFlow"}],"message":"ok"}`))
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	defer mockProjectServer.Close()

	mockTaskServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch r.URL.Path {
		case "/internal/tasks/stats":
			_, _ = w.Write([]byte(`{"success":true,"data":{"total":5,"todoCount":2,"inProgressCount":1,"doneCount":2,"completionPercentage":40,"priorityCounts":{"Low":1,"Medium":2,"High":2}},"message":"ok"}`))
		case "/internal/tasks/recent":
			_, _ = w.Write([]byte(`{"success":true,"data":[{"id":"aaaa1111-1111-1111-1111-111111111111","title":"Recent Task"}],"message":"ok"}`))
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	defer mockTaskServer.Close()

	client := clients.NewServiceClient(2 * time.Second)
	h := handlers.NewGatewayHandler(client, mockTaskServer.URL, mockProjectServer.URL)
	router := gin.New()
	routes.RegisterRoutes(router, h)

	// 1. Test aggregated dashboard stats
	req := httptest.NewRequest(http.MethodGet, "/api/dashboard/stats", nil)
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 OK, got %d: %s", w.Code, w.Body.String())
	}

	var env struct {
		Success bool                           `json:"success"`
		Data    handlers.DashboardStatsResponse `json:"data"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &env); err != nil {
		t.Fatalf("failed to decode response: %v", err)
	}
	if !env.Success || env.Data.TotalProjects != 4 || env.Data.TotalTasks != 5 || len(env.Data.RecentTasks) != 1 {
		t.Fatalf("unexpected dashboard stats: %+v", env.Data)
	}

	// 2. Test proxy to Project Service
	req = httptest.NewRequest(http.MethodGet, "/api/projects?status=Active", nil)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("expected 200 OK from proxy, got %d", w.Code)
	}
}

func TestGatewayUnavailableServiceError(t *testing.T) {
	gin.SetMode(gin.TestMode)

	client := clients.NewServiceClient(500 * time.Millisecond)
	h := handlers.NewGatewayHandler(client, "http://127.0.0.1:59999", "http://127.0.0.1:59998")
	router := gin.New()
	routes.RegisterRoutes(router, h)

	req := httptest.NewRequest(http.MethodGet, "/api/projects", nil)
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusServiceUnavailable {
		t.Fatalf("expected 503 Service Unavailable, got %d", w.Code)
	}
}

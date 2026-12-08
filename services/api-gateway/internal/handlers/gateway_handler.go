package handlers

import (
	"errors"
	"net/http"
	"sync"

	"taskflow/api-gateway/internal/clients"

	"github.com/gin-gonic/gin"
)

// GatewayHandler handles proxying and aggregation for the API Gateway.
type GatewayHandler struct {
	client            *clients.ServiceClient
	taskServiceURL    string
	projectServiceURL string
}

// NewGatewayHandler creates a new GatewayHandler.
func NewGatewayHandler(client *clients.ServiceClient, taskServiceURL, projectServiceURL string) *GatewayHandler {
	return &GatewayHandler{
		client:            client,
		taskServiceURL:    taskServiceURL,
		projectServiceURL: projectServiceURL,
	}
}

type apiResponse struct {
	Success bool        `json:"success"`
	Data    interface{} `json:"data"`
	Message string      `json:"message"`
}

func respondError(c *gin.Context, statusCode int, message string) {
	c.JSON(statusCode, apiResponse{
		Success: false,
		Data:    nil,
		Message: message,
	})
}

func respondSuccess(c *gin.Context, statusCode int, data interface{}, message string) {
	c.JSON(statusCode, apiResponse{
		Success: true,
		Data:    data,
		Message: message,
	})
}

// HealthCheck reports gateway health.
func (h *GatewayHandler) HealthCheck(c *gin.Context) {
	respondSuccess(c, http.StatusOK, gin.H{"service": "api-gateway", "status": "up"}, "API Gateway is healthy")
}

// ProxyToProjectService forwards requests to the Project Service.
func (h *GatewayHandler) ProxyToProjectService(c *gin.Context) {
	h.proxy(c, h.projectServiceURL, "Project Service")
}

// ProxyToTaskService forwards requests to the Task Service.
func (h *GatewayHandler) ProxyToTaskService(c *gin.Context) {
	h.proxy(c, h.taskServiceURL, "Task Service")
}

func (h *GatewayHandler) proxy(c *gin.Context, baseURL, serviceName string) {
	// Strip "/api" prefix when forwarding to downstream service
	path := c.Request.URL.Path
	if len(path) >= 4 && path[:4] == "/api" {
		path = path[4:]
	}
	targetURL := baseURL + path
	if rawQuery := c.Request.URL.RawQuery; rawQuery != "" {
		targetURL += "?" + rawQuery
	}

	statusCode, contentType, body, err := h.client.Forward(
		c.Request.Context(),
		c.Request.Method,
		targetURL,
		c.Request.Body,
		c.GetHeader("Content-Type"),
	)
	if err != nil {
		if errors.Is(err, clients.ErrGatewayTimeout) {
			respondError(c, http.StatusGatewayTimeout, serviceName+" timed out")
			return
		}
		respondError(c, http.StatusServiceUnavailable, serviceName+" is unavailable")
		return
	}

	c.Data(statusCode, contentType, body)
}

type projectStatsDTO struct {
	Total    int64 `json:"total"`
	Active   int64 `json:"active"`
	Archived int64 `json:"archived"`
}

type taskStatsDTO struct {
	Total                int64            `json:"total"`
	TodoCount            int64            `json:"todoCount"`
	InProgressCount      int64            `json:"inProgressCount"`
	DoneCount            int64            `json:"doneCount"`
	CompletionPercentage float64          `json:"completionPercentage"`
	PriorityCounts       map[string]int64 `json:"priorityCounts"`
}

// DashboardStatsResponse is the aggregated payload returned by GET /api/dashboard/stats.
type DashboardStatsResponse struct {
	TotalProjects        int64                    `json:"totalProjects"`
	ActiveProjectsCount  int64                    `json:"activeProjectsCount"`
	ArchivedProjects     int64                    `json:"archivedProjects"`
	TotalTasks           int64                    `json:"totalTasks"`
	TodoCount            int64                    `json:"todoCount"`
	InProgressCount      int64                    `json:"inProgressCount"`
	DoneCount            int64                    `json:"doneCount"`
	CompletionPercentage float64                  `json:"completionPercentage"`
	PriorityStats        map[string]int64         `json:"priorityStats"`
	RecentTasks          []map[string]interface{} `json:"recentTasks"`
	ActiveProjects       []map[string]interface{} `json:"activeProjects"`
}

// GetDashboardStats aggregates data from Project Service and Task Service.
func (h *GatewayHandler) GetDashboardStats(c *gin.Context) {
	ctx := c.Request.Context()

	var (
		projStats      projectStatsDTO
		taskStats      taskStatsDTO
		recentTasks    []map[string]interface{}
		activeProjects []map[string]interface{}

		projErr, taskErr, recentErr, activeErr error
		wg                                     sync.WaitGroup
	)

	wg.Add(4)
	go func() {
		defer wg.Done()
		projErr = h.client.FetchData(ctx, h.projectServiceURL+"/internal/projects/stats", &projStats)
	}()
	go func() {
		defer wg.Done()
		activeErr = h.client.FetchData(ctx, h.projectServiceURL+"/projects?status=Active", &activeProjects)
	}()
	go func() {
		defer wg.Done()
		taskErr = h.client.FetchData(ctx, h.taskServiceURL+"/internal/tasks/stats", &taskStats)
	}()
	go func() {
		defer wg.Done()
		recentErr = h.client.FetchData(ctx, h.taskServiceURL+"/internal/tasks/recent?limit=5", &recentTasks)
	}()
	wg.Wait()

	if projErr != nil || activeErr != nil {
		respondError(c, http.StatusServiceUnavailable, "Project Service is unavailable")
		return
	}
	if taskErr != nil || recentErr != nil {
		respondError(c, http.StatusServiceUnavailable, "Task Service is unavailable")
		return
	}

	if recentTasks == nil {
		recentTasks = []map[string]interface{}{}
	}
	if activeProjects == nil {
		activeProjects = []map[string]interface{}{}
	}

	resp := DashboardStatsResponse{
		TotalProjects:        projStats.Total,
		ActiveProjectsCount:  projStats.Active,
		ArchivedProjects:     projStats.Archived,
		TotalTasks:           taskStats.Total,
		TodoCount:            taskStats.TodoCount,
		InProgressCount:      taskStats.InProgressCount,
		DoneCount:            taskStats.DoneCount,
		CompletionPercentage: taskStats.CompletionPercentage,
		PriorityStats:        taskStats.PriorityCounts,
		RecentTasks:          recentTasks,
		ActiveProjects:       activeProjects,
	}

	respondSuccess(c, http.StatusOK, resp, "Dashboard statistics retrieved successfully")
}

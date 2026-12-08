package handlers

import (
	"errors"
	"net/http"
	"strconv"

	"taskflow/task-service/internal/repositories"
	"taskflow/task-service/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// TaskHandler handles HTTP requests for tasks.
type TaskHandler struct {
	service services.TaskService
}

// NewTaskHandler creates a new TaskHandler.
func NewTaskHandler(service services.TaskService) *TaskHandler {
	return &TaskHandler{service: service}
}

// RegisterRoutes attaches task routes to the Gin router.
func (h *TaskHandler) RegisterRoutes(router *gin.Engine) {
	router.GET("/health", HealthCheck)

	tasks := router.Group("/tasks")
	{
		tasks.GET("", h.GetTasks)
		tasks.GET("/:id", h.GetTaskByID)
		tasks.POST("", h.CreateTask)
		tasks.PUT("/:id", h.UpdateTask)
		tasks.PATCH("/:id/status", h.UpdateTaskStatus)
		tasks.DELETE("/:id", h.DeleteTask)
	}

	internal := router.Group("/internal/tasks")
	{
		internal.GET("/stats", h.GetStats)
		internal.GET("/recent", h.GetRecentTasks)
	}
}

func (h *TaskHandler) GetTasks(c *gin.Context) {
	var projectIDPtr *uuid.UUID
	if pidStr := c.Query("projectId"); pidStr != "" {
		pid, err := uuid.Parse(pidStr)
		if err != nil {
			respondError(c, http.StatusBadRequest, "Invalid projectId parameter")
			return
		}
		projectIDPtr = &pid
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))

	filter := repositories.TaskFilter{
		Search:    c.Query("search"),
		ProjectID: projectIDPtr,
		Status:    c.Query("status"),
		Priority:  c.Query("priority"),
		SortBy:    c.Query("sortBy"),
		SortOrder: c.Query("sortOrder"),
		Page:      page,
		Limit:     limit,
	}

	result, err := h.service.GetTasks(filter)
	if err != nil {
		if errors.Is(err, services.ErrInvalidInput) {
			respondError(c, http.StatusBadRequest, "Invalid query parameters")
			return
		}
		respondError(c, http.StatusInternalServerError, "Failed to retrieve tasks")
		return
	}

	respondSuccess(c, http.StatusOK, result, "Tasks retrieved successfully")
}

func (h *TaskHandler) GetTaskByID(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		respondError(c, http.StatusBadRequest, "Invalid task ID")
		return
	}

	task, err := h.service.GetTaskByID(id)
	if err != nil {
		if errors.Is(err, services.ErrTaskNotFound) {
			respondError(c, http.StatusNotFound, "Task not found")
			return
		}
		respondError(c, http.StatusInternalServerError, "Failed to retrieve task")
		return
	}

	respondSuccess(c, http.StatusOK, task, "Task retrieved successfully")
}

func (h *TaskHandler) CreateTask(c *gin.Context) {
	var input services.CreateTaskInput
	if err := c.ShouldBindJSON(&input); err != nil {
		respondError(c, http.StatusBadRequest, "Invalid request payload")
		return
	}

	task, err := h.service.CreateTask(c.Request.Context(), input)
	if err != nil {
		switch {
		case errors.Is(err, services.ErrInvalidInput):
			respondError(c, http.StatusBadRequest, "Invalid task fields")
		case errors.Is(err, services.ErrProjectNotFound):
			respondError(c, http.StatusBadRequest, "Referenced project does not exist")
		case errors.Is(err, services.ErrProjectArchived):
			respondError(c, http.StatusBadRequest, "Cannot create task in an archived project")
		case errors.Is(err, services.ErrProjectCheckFailed):
			respondError(c, http.StatusServiceUnavailable, "Project Service unavailable for validation")
		default:
			respondError(c, http.StatusInternalServerError, "Failed to create task")
		}
		return
	}

	respondSuccess(c, http.StatusCreated, task, "Task created successfully")
}

func (h *TaskHandler) UpdateTask(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		respondError(c, http.StatusBadRequest, "Invalid task ID")
		return
	}

	var input services.UpdateTaskInput
	if err := c.ShouldBindJSON(&input); err != nil {
		respondError(c, http.StatusBadRequest, "Invalid request payload")
		return
	}

	task, err := h.service.UpdateTask(c.Request.Context(), id, input)
	if err != nil {
		switch {
		case errors.Is(err, services.ErrTaskNotFound):
			respondError(c, http.StatusNotFound, "Task not found")
		case errors.Is(err, services.ErrInvalidInput):
			respondError(c, http.StatusBadRequest, "Invalid task update fields")
		case errors.Is(err, services.ErrProjectNotFound):
			respondError(c, http.StatusBadRequest, "Referenced project does not exist")
		case errors.Is(err, services.ErrProjectArchived):
			respondError(c, http.StatusBadRequest, "Cannot assign task to an archived project")
		case errors.Is(err, services.ErrProjectCheckFailed):
			respondError(c, http.StatusServiceUnavailable, "Project Service unavailable for validation")
		default:
			respondError(c, http.StatusInternalServerError, "Failed to update task")
		}
		return
	}

	respondSuccess(c, http.StatusOK, task, "Task updated successfully")
}

func (h *TaskHandler) UpdateTaskStatus(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		respondError(c, http.StatusBadRequest, "Invalid task ID")
		return
	}

	var input services.UpdateTaskStatusInput
	if err := c.ShouldBindJSON(&input); err != nil {
		respondError(c, http.StatusBadRequest, "Invalid request payload")
		return
	}

	task, err := h.service.UpdateTaskStatus(id, input.Status)
	if err != nil {
		switch {
		case errors.Is(err, services.ErrTaskNotFound):
			respondError(c, http.StatusNotFound, "Task not found")
		case errors.Is(err, services.ErrInvalidInput):
			respondError(c, http.StatusBadRequest, "Invalid task status")
		default:
			respondError(c, http.StatusInternalServerError, "Failed to update task status")
		}
		return
	}

	respondSuccess(c, http.StatusOK, task, "Task status updated successfully")
}

func (h *TaskHandler) DeleteTask(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		respondError(c, http.StatusBadRequest, "Invalid task ID")
		return
	}

	if err := h.service.DeleteTask(id); err != nil {
		if errors.Is(err, services.ErrTaskNotFound) {
			respondError(c, http.StatusNotFound, "Task not found")
			return
		}
		respondError(c, http.StatusInternalServerError, "Failed to delete task")
		return
	}

	respondSuccess(c, http.StatusOK, nil, "Task deleted successfully")
}

func (h *TaskHandler) GetStats(c *gin.Context) {
	stats, err := h.service.GetStats()
	if err != nil {
		respondError(c, http.StatusInternalServerError, "Failed to retrieve task statistics")
		return
	}
	respondSuccess(c, http.StatusOK, stats, "Task statistics retrieved successfully")
}

func (h *TaskHandler) GetRecentTasks(c *gin.Context) {
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "5"))
	tasks, err := h.service.GetRecentTasks(limit)
	if err != nil {
		respondError(c, http.StatusInternalServerError, "Failed to retrieve recent tasks")
		return
	}
	respondSuccess(c, http.StatusOK, tasks, "Recent tasks retrieved successfully")
}

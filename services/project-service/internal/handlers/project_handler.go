package handlers

import (
	"errors"
	"net/http"

	"taskflow/project-service/internal/repositories"
	"taskflow/project-service/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// ProjectHandler handles HTTP requests for projects.
type ProjectHandler struct {
	service services.ProjectService
}

// NewProjectHandler creates a new ProjectHandler.
func NewProjectHandler(service services.ProjectService) *ProjectHandler {
	return &ProjectHandler{service: service}
}

// RegisterRoutes attaches project routes to the given Gin router.
func (h *ProjectHandler) RegisterRoutes(router *gin.Engine) {
	router.GET("/health", HealthCheck)

	projects := router.Group("/projects")
	{
		projects.GET("", h.GetProjects)
		projects.GET("/:id", h.GetProjectByID)
		projects.POST("", h.CreateProject)
		projects.PUT("/:id", h.UpdateProject)
		projects.DELETE("/:id", h.ArchiveProject)
	}

	internal := router.Group("/internal/projects")
	{
		internal.GET("/:id/validate", h.ValidateProject)
		internal.GET("/stats", h.GetStats)
	}
}

func (h *ProjectHandler) GetProjects(c *gin.Context) {
	filter := repositories.ProjectFilter{
		Status: c.Query("status"),
		Search: c.Query("search"),
	}

	projects, err := h.service.GetProjects(filter)
	if err != nil {
		if errors.Is(err, services.ErrInvalidInput) {
			respondError(c, http.StatusBadRequest, "Invalid filter parameters")
			return
		}
		respondError(c, http.StatusInternalServerError, "Failed to retrieve projects")
		return
	}

	respondSuccess(c, http.StatusOK, projects, "Projects retrieved successfully")
}

func (h *ProjectHandler) GetProjectByID(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		respondError(c, http.StatusBadRequest, "Invalid project ID")
		return
	}

	project, err := h.service.GetProjectByID(id)
	if err != nil {
		if errors.Is(err, services.ErrProjectNotFound) {
			respondError(c, http.StatusNotFound, "Project not found")
			return
		}
		respondError(c, http.StatusInternalServerError, "Failed to retrieve project")
		return
	}

	respondSuccess(c, http.StatusOK, project, "Project retrieved successfully")
}

func (h *ProjectHandler) CreateProject(c *gin.Context) {
	var input services.CreateProjectInput
	if err := c.ShouldBindJSON(&input); err != nil {
		respondError(c, http.StatusBadRequest, "Invalid request payload")
		return
	}

	project, err := h.service.CreateProject(input)
	if err != nil {
		if errors.Is(err, services.ErrInvalidInput) {
			respondError(c, http.StatusBadRequest, "Project name is required and must be under 255 characters")
			return
		}
		respondError(c, http.StatusInternalServerError, "Failed to create project")
		return
	}

	respondSuccess(c, http.StatusCreated, project, "Project created successfully")
}

func (h *ProjectHandler) UpdateProject(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		respondError(c, http.StatusBadRequest, "Invalid project ID")
		return
	}

	var input services.UpdateProjectInput
	if err := c.ShouldBindJSON(&input); err != nil {
		respondError(c, http.StatusBadRequest, "Invalid request payload")
		return
	}

	project, err := h.service.UpdateProject(id, input)
	if err != nil {
		switch {
		case errors.Is(err, services.ErrProjectNotFound):
			respondError(c, http.StatusNotFound, "Project not found")
		case errors.Is(err, services.ErrInvalidInput):
			respondError(c, http.StatusBadRequest, "Invalid project update fields")
		default:
			respondError(c, http.StatusInternalServerError, "Failed to update project")
		}
		return
	}

	respondSuccess(c, http.StatusOK, project, "Project updated successfully")
}

func (h *ProjectHandler) ArchiveProject(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		respondError(c, http.StatusBadRequest, "Invalid project ID")
		return
	}

	project, err := h.service.ArchiveProject(id)
	if err != nil {
		if errors.Is(err, services.ErrProjectNotFound) {
			respondError(c, http.StatusNotFound, "Project not found")
			return
		}
		respondError(c, http.StatusInternalServerError, "Failed to archive project")
		return
	}

	respondSuccess(c, http.StatusOK, project, "Project archived successfully")
}

func (h *ProjectHandler) ValidateProject(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		respondError(c, http.StatusBadRequest, "Invalid project ID")
		return
	}

	result, err := h.service.ValidateProject(id)
	if err != nil {
		respondError(c, http.StatusInternalServerError, "Failed to validate project")
		return
	}

	if !result.Exists {
		respondSuccess(c, http.StatusOK, result, "Project does not exist")
		return
	}

	respondSuccess(c, http.StatusOK, result, "Project validated successfully")
}

func (h *ProjectHandler) GetStats(c *gin.Context) {
	stats, err := h.service.GetStats()
	if err != nil {
		respondError(c, http.StatusInternalServerError, "Failed to retrieve project statistics")
		return
	}
	respondSuccess(c, http.StatusOK, stats, "Project statistics retrieved successfully")
}

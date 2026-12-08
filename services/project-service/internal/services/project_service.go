package services

import (
	"errors"
	"strings"

	"taskflow/project-service/internal/models"
	"taskflow/project-service/internal/repositories"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

var (
	ErrProjectNotFound  = errors.New("project not found")
	ErrInvalidInput     = errors.New("invalid input")
	ErrAlreadyArchived  = errors.New("project is already archived")
)

// CreateProjectInput defines the payload to create a project.
type CreateProjectInput struct {
	Name        string  `json:"name" binding:"required"`
	Description *string `json:"description"`
	Color       *string `json:"color"`
}

// UpdateProjectInput defines the payload to update a project.
type UpdateProjectInput struct {
	Name        *string `json:"name"`
	Description *string `json:"description"`
	Status      *string `json:"status"`
	Color       *string `json:"color"`
}

// ProjectValidationResult represents the validation response for internal callers.
type ProjectValidationResult struct {
	Valid   bool            `json:"valid"`
	Exists  bool            `json:"exists"`
	Active  bool            `json:"active"`
	Project *models.Project `json:"project,omitempty"`
}

// ProjectStats summarizes project counts.
type ProjectStats struct {
	Total    int64 `json:"total"`
	Active   int64 `json:"active"`
	Archived int64 `json:"archived"`
}

// ProjectService defines business operations for projects.
type ProjectService interface {
	CreateProject(input CreateProjectInput) (*models.Project, error)
	GetProjects(filter repositories.ProjectFilter) ([]models.Project, error)
	GetProjectByID(id uuid.UUID) (*models.Project, error)
	UpdateProject(id uuid.UUID, input UpdateProjectInput) (*models.Project, error)
	ArchiveProject(id uuid.UUID) (*models.Project, error)
	ValidateProject(id uuid.UUID) (*ProjectValidationResult, error)
	GetStats() (*ProjectStats, error)
}

type projectService struct {
	repo repositories.ProjectRepository
}

// NewProjectService creates a new ProjectService.
func NewProjectService(repo repositories.ProjectRepository) ProjectService {
	return &projectService{repo: repo}
}

func (s *projectService) CreateProject(input CreateProjectInput) (*models.Project, error) {
	name := strings.TrimSpace(input.Name)
	if name == "" || len(name) > 255 {
		return nil, ErrInvalidInput
	}

	defaultColor := "#3B82F6"
	color := input.Color
	if color == nil || strings.TrimSpace(*color) == "" {
		color = &defaultColor
	}

	project := &models.Project{
		Name:        name,
		Description: input.Description,
		Status:      models.ProjectStatusActive,
		Color:       color,
	}

	if err := s.repo.Create(project); err != nil {
		return nil, err
	}
	return project, nil
}

func (s *projectService) GetProjects(filter repositories.ProjectFilter) ([]models.Project, error) {
	if filter.Status != "" && !models.IsValidStatus(filter.Status) {
		return nil, ErrInvalidInput
	}
	return s.repo.FindAll(filter)
}

func (s *projectService) GetProjectByID(id uuid.UUID) (*models.Project, error) {
	project, err := s.repo.FindByID(id)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrProjectNotFound
		}
		return nil, err
	}
	return project, nil
}

func (s *projectService) UpdateProject(id uuid.UUID, input UpdateProjectInput) (*models.Project, error) {
	project, err := s.GetProjectByID(id)
	if err != nil {
		return nil, err
	}

	if input.Name != nil {
		name := strings.TrimSpace(*input.Name)
		if name == "" || len(name) > 255 {
			return nil, ErrInvalidInput
		}
		project.Name = name
	}

	if input.Description != nil {
		project.Description = input.Description
	}

	if input.Status != nil {
		if !models.IsValidStatus(*input.Status) {
			return nil, ErrInvalidInput
		}
		project.Status = *input.Status
	}

	if input.Color != nil {
		color := strings.TrimSpace(*input.Color)
		if len(color) > 30 {
			return nil, ErrInvalidInput
		}
		project.Color = &color
	}

	if err := s.repo.Update(project); err != nil {
		return nil, err
	}
	return project, nil
}

func (s *projectService) ArchiveProject(id uuid.UUID) (*models.Project, error) {
	project, err := s.GetProjectByID(id)
	if err != nil {
		return nil, err
	}

	if project.Status == models.ProjectStatusArchived {
		return project, nil
	}

	project.Status = models.ProjectStatusArchived
	if err := s.repo.Update(project); err != nil {
		return nil, err
	}
	return project, nil
}

func (s *projectService) ValidateProject(id uuid.UUID) (*ProjectValidationResult, error) {
	project, err := s.repo.FindByID(id)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return &ProjectValidationResult{
				Valid:  false,
				Exists: false,
				Active: false,
			}, nil
		}
		return nil, err
	}

	isActive := project.Status == models.ProjectStatusActive
	return &ProjectValidationResult{
		Valid:   isActive,
		Exists:  true,
		Active:  isActive,
		Project: project,
	}, nil
}

func (s *projectService) GetStats() (*ProjectStats, error) {
	total, active, archived, err := s.repo.CountByStatus()
	if err != nil {
		return nil, err
	}
	return &ProjectStats{
		Total:    total,
		Active:   active,
		Archived: archived,
	}, nil
}

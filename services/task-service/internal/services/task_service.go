package services

import (
	"context"
	"errors"
	"strings"
	"time"

	"taskflow/task-service/internal/clients"
	"taskflow/task-service/internal/models"
	"taskflow/task-service/internal/repositories"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

var (
	ErrTaskNotFound        = errors.New("task not found")
	ErrInvalidInput        = errors.New("invalid input")
	ErrProjectNotFound     = errors.New("referenced project not found")
	ErrProjectArchived     = errors.New("cannot assign task to an archived project")
	ErrProjectCheckFailed  = errors.New("unable to validate project with project service")
)

// CreateTaskInput defines the payload to create a task.
type CreateTaskInput struct {
	ProjectID   string     `json:"projectId" binding:"required"`
	Title       string     `json:"title" binding:"required"`
	Description *string    `json:"description"`
	Status      string     `json:"status"`
	Priority    string     `json:"priority"`
	DueDate     *time.Time `json:"dueDate"`
}

// UpdateTaskInput defines the payload to update a task.
type UpdateTaskInput struct {
	ProjectID   *string    `json:"projectId"`
	Title       *string    `json:"title"`
	Description *string    `json:"description"`
	Status      *string    `json:"status"`
	Priority    *string    `json:"priority"`
	DueDate     *time.Time `json:"dueDate"`
}

// UpdateTaskStatusInput defines the payload to update only task status.
type UpdateTaskStatusInput struct {
	Status string `json:"status" binding:"required"`
}

// TaskService defines business operations for tasks.
type TaskService interface {
	CreateTask(ctx context.Context, input CreateTaskInput) (*models.Task, error)
	GetTasks(filter repositories.TaskFilter) (*repositories.PaginatedTasks, error)
	GetTaskByID(id uuid.UUID) (*models.Task, error)
	UpdateTask(ctx context.Context, id uuid.UUID, input UpdateTaskInput) (*models.Task, error)
	UpdateTaskStatus(id uuid.UUID, status string) (*models.Task, error)
	DeleteTask(id uuid.UUID) error
	GetStats() (*repositories.TaskStats, error)
	GetRecentTasks(limit int) ([]models.Task, error)
}

type taskService struct {
	repo          repositories.TaskRepository
	projectClient clients.ProjectClient
}

// NewTaskService creates a new TaskService.
func NewTaskService(repo repositories.TaskRepository, projectClient clients.ProjectClient) TaskService {
	return &taskService{
		repo:          repo,
		projectClient: projectClient,
	}
}

func (s *taskService) validateProjectRef(ctx context.Context, projectID uuid.UUID) error {
	res, err := s.projectClient.ValidateProject(ctx, projectID)
	if err != nil {
		return ErrProjectCheckFailed
	}
	if !res.Exists {
		return ErrProjectNotFound
	}
	if !res.Active {
		return ErrProjectArchived
	}
	return nil
}

func (s *taskService) CreateTask(ctx context.Context, input CreateTaskInput) (*models.Task, error) {
	projectID, err := uuid.Parse(strings.TrimSpace(input.ProjectID))
	if err != nil {
		return nil, ErrInvalidInput
	}

	title := strings.TrimSpace(input.Title)
	if title == "" || len(title) > 255 {
		return nil, ErrInvalidInput
	}

	status := input.Status
	if status == "" {
		status = models.TaskStatusTodo
	}
	if !models.IsValidStatus(status) {
		return nil, ErrInvalidInput
	}

	priority := input.Priority
	if priority == "" {
		priority = models.TaskPriorityMedium
	}
	if !models.IsValidPriority(priority) {
		return nil, ErrInvalidInput
	}

	if err := s.validateProjectRef(ctx, projectID); err != nil {
		return nil, err
	}

	task := &models.Task{
		ProjectID:   projectID,
		Title:       title,
		Description: input.Description,
		Status:      status,
		Priority:    priority,
		DueDate:     input.DueDate,
	}

	if err := s.repo.Create(task); err != nil {
		return nil, err
	}
	return task, nil
}

func (s *taskService) GetTasks(filter repositories.TaskFilter) (*repositories.PaginatedTasks, error) {
	if filter.Status != "" && !models.IsValidStatus(filter.Status) {
		return nil, ErrInvalidInput
	}
	if filter.Priority != "" && !models.IsValidPriority(filter.Priority) {
		return nil, ErrInvalidInput
	}
	if filter.SortBy != "" && filter.SortBy != "dueDate" && filter.SortBy != "createdAt" {
		return nil, ErrInvalidInput
	}
	if filter.SortOrder != "" && filter.SortOrder != "asc" && filter.SortOrder != "desc" {
		return nil, ErrInvalidInput
	}
	return s.repo.FindAll(filter)
}

func (s *taskService) GetTaskByID(id uuid.UUID) (*models.Task, error) {
	task, err := s.repo.FindByID(id)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrTaskNotFound
		}
		return nil, err
	}
	return task, nil
}

func (s *taskService) UpdateTask(ctx context.Context, id uuid.UUID, input UpdateTaskInput) (*models.Task, error) {
	task, err := s.GetTaskByID(id)
	if err != nil {
		return nil, err
	}

	if input.ProjectID != nil {
		newProjectID, err := uuid.Parse(strings.TrimSpace(*input.ProjectID))
		if err != nil {
			return nil, ErrInvalidInput
		}
		if newProjectID != task.ProjectID {
			if err := s.validateProjectRef(ctx, newProjectID); err != nil {
				return nil, err
			}
			task.ProjectID = newProjectID
		}
	}

	if input.Title != nil {
		title := strings.TrimSpace(*input.Title)
		if title == "" || len(title) > 255 {
			return nil, ErrInvalidInput
		}
		task.Title = title
	}

	if input.Description != nil {
		task.Description = input.Description
	}

	if input.Status != nil {
		if !models.IsValidStatus(*input.Status) {
			return nil, ErrInvalidInput
		}
		task.Status = *input.Status
	}

	if input.Priority != nil {
		if !models.IsValidPriority(*input.Priority) {
			return nil, ErrInvalidInput
		}
		task.Priority = *input.Priority
	}

	if input.DueDate != nil {
		task.DueDate = input.DueDate
	}

	if err := s.repo.Update(task); err != nil {
		return nil, err
	}
	return task, nil
}

func (s *taskService) UpdateTaskStatus(id uuid.UUID, status string) (*models.Task, error) {
	if !models.IsValidStatus(status) {
		return nil, ErrInvalidInput
	}

	task, err := s.GetTaskByID(id)
	if err != nil {
		return nil, err
	}

	task.Status = status
	if err := s.repo.Update(task); err != nil {
		return nil, err
	}
	return task, nil
}

func (s *taskService) DeleteTask(id uuid.UUID) error {
	if _, err := s.GetTaskByID(id); err != nil {
		return err
	}
	return s.repo.Delete(id)
}

func (s *taskService) GetStats() (*repositories.TaskStats, error) {
	return s.repo.GetStats()
}

func (s *taskService) GetRecentTasks(limit int) ([]models.Task, error) {
	return s.repo.FindRecent(limit)
}

package repositories

import (
	"taskflow/task-service/internal/models"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// TaskFilter holds pagination, filtering, and sorting parameters.
type TaskFilter struct {
	Search    string
	ProjectID *uuid.UUID
	Status    string
	Priority  string
	SortBy    string // dueDate or createdAt
	SortOrder string // asc or desc
	Page      int
	Limit     int
}

// PaginatedTasks holds tasks and pagination metadata.
type PaginatedTasks struct {
	Items      []models.Task `json:"items"`
	Total      int64         `json:"total"`
	Page       int           `json:"page"`
	Limit      int           `json:"limit"`
	TotalPages int           `json:"totalPages"`
}

// TaskStats holds aggregated task counts.
type TaskStats struct {
	Total                int64            `json:"total"`
	TodoCount            int64            `json:"todoCount"`
	InProgressCount      int64            `json:"inProgressCount"`
	DoneCount            int64            `json:"doneCount"`
	CompletionPercentage float64          `json:"completionPercentage"`
	PriorityCounts       map[string]int64 `json:"priorityCounts"`
}

// TaskRepository defines database operations for tasks.
type TaskRepository interface {
	Create(task *models.Task) error
	FindAll(filter TaskFilter) (*PaginatedTasks, error)
	FindByID(id uuid.UUID) (*models.Task, error)
	Update(task *models.Task) error
	Delete(id uuid.UUID) error
	GetStats() (*TaskStats, error)
	FindRecent(limit int) ([]models.Task, error)
}

type taskRepository struct {
	db *gorm.DB
}

// NewTaskRepository creates a new GORM-backed TaskRepository.
func NewTaskRepository(db *gorm.DB) TaskRepository {
	return &taskRepository{db: db}
}

func (r *taskRepository) Create(task *models.Task) error {
	return r.db.Create(task).Error
}

func (r *taskRepository) FindAll(filter TaskFilter) (*PaginatedTasks, error) {
	query := r.db.Model(&models.Task{})

	if filter.Search != "" {
		likePattern := "%" + filter.Search + "%"
		query = query.Where("LOWER(title) LIKE LOWER(?)", likePattern)
	}
	if filter.ProjectID != nil {
		query = query.Where("project_id = ?", *filter.ProjectID)
	}
	if filter.Status != "" {
		query = query.Where("status = ?", filter.Status)
	}
	if filter.Priority != "" {
		query = query.Where("priority = ?", filter.Priority)
	}

	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, err
	}

	sortColumn := "created_at"
	if filter.SortBy == "dueDate" {
		sortColumn = "due_date"
	}
	sortDir := "DESC"
	if filter.SortOrder == "asc" {
		sortDir = "ASC"
	}

	page := filter.Page
	if page < 1 {
		page = 1
	}
	limit := filter.Limit
	if limit < 1 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}
	offset := (page - 1) * limit

	var tasks []models.Task
	if err := query.Order(sortColumn + " " + sortDir).Offset(offset).Limit(limit).Find(&tasks).Error; err != nil {
		return nil, err
	}

	totalPages := int((total + int64(limit) - 1) / int64(limit))
	if totalPages == 0 {
		totalPages = 1
	}

	return &PaginatedTasks{
		Items:      tasks,
		Total:      total,
		Page:       page,
		Limit:      limit,
		TotalPages: totalPages,
	}, nil
}

func (r *taskRepository) FindByID(id uuid.UUID) (*models.Task, error) {
	var task models.Task
	if err := r.db.First(&task, "id = ?", id).Error; err != nil {
		return nil, err
	}
	return &task, nil
}

func (r *taskRepository) Update(task *models.Task) error {
	return r.db.Save(task).Error
}

func (r *taskRepository) Delete(id uuid.UUID) error {
	return r.db.Delete(&models.Task{}, "id = ?", id).Error
}

func (r *taskRepository) GetStats() (*TaskStats, error) {
	var total, todo, inProgress, done int64
	var low, medium, high int64

	if err := r.db.Model(&models.Task{}).Count(&total).Error; err != nil {
		return nil, err
	}
	if err := r.db.Model(&models.Task{}).Where("status = ?", models.TaskStatusTodo).Count(&todo).Error; err != nil {
		return nil, err
	}
	if err := r.db.Model(&models.Task{}).Where("status = ?", models.TaskStatusInProgress).Count(&inProgress).Error; err != nil {
		return nil, err
	}
	if err := r.db.Model(&models.Task{}).Where("status = ?", models.TaskStatusDone).Count(&done).Error; err != nil {
		return nil, err
	}

	if err := r.db.Model(&models.Task{}).Where("priority = ?", models.TaskPriorityLow).Count(&low).Error; err != nil {
		return nil, err
	}
	if err := r.db.Model(&models.Task{}).Where("priority = ?", models.TaskPriorityMedium).Count(&medium).Error; err != nil {
		return nil, err
	}
	if err := r.db.Model(&models.Task{}).Where("priority = ?", models.TaskPriorityHigh).Count(&high).Error; err != nil {
		return nil, err
	}

	completionPct := 0.0
	if total > 0 {
		completionPct = float64(done) / float64(total) * 100.0
	}

	return &TaskStats{
		Total:                total,
		TodoCount:            todo,
		InProgressCount:      inProgress,
		DoneCount:            done,
		CompletionPercentage: completionPct,
		PriorityCounts: map[string]int64{
			models.TaskPriorityLow:    low,
			models.TaskPriorityMedium: medium,
			models.TaskPriorityHigh:   high,
		},
	}, nil
}

func (r *taskRepository) FindRecent(limit int) ([]models.Task, error) {
	if limit <= 0 {
		limit = 5
	}
	var tasks []models.Task
	if err := r.db.Order("created_at DESC").Limit(limit).Find(&tasks).Error; err != nil {
		return nil, err
	}
	return tasks, nil
}

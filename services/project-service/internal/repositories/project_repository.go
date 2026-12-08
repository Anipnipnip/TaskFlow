package repositories

import (
	"taskflow/project-service/internal/models"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// ProjectFilter holds optional query filters for listing projects.
type ProjectFilter struct {
	Status string
	Search string
}

// ProjectRepository defines data access operations for projects.
type ProjectRepository interface {
	Create(project *models.Project) error
	FindAll(filter ProjectFilter) ([]models.Project, error)
	FindByID(id uuid.UUID) (*models.Project, error)
	Update(project *models.Project) error
	CountByStatus() (total int64, active int64, archived int64, err error)
}

type projectRepository struct {
	db *gorm.DB
}

// NewProjectRepository creates a new GORM-backed ProjectRepository.
func NewProjectRepository(db *gorm.DB) ProjectRepository {
	return &projectRepository{db: db}
}

func (r *projectRepository) Create(project *models.Project) error {
	return r.db.Create(project).Error
}

func (r *projectRepository) FindAll(filter ProjectFilter) ([]models.Project, error) {
	var projects []models.Project
	query := r.db.Model(&models.Project{})

	if filter.Status != "" {
		query = query.Where("status = ?", filter.Status)
	}
	if filter.Search != "" {
		likePattern := "%" + filter.Search + "%"
		query = query.Where("LOWER(name) LIKE LOWER(?)", likePattern)
	}

	if err := query.Order("created_at DESC").Find(&projects).Error; err != nil {
		return nil, err
	}
	return projects, nil
}

func (r *projectRepository) FindByID(id uuid.UUID) (*models.Project, error) {
	var project models.Project
	if err := r.db.First(&project, "id = ?", id).Error; err != nil {
		return nil, err
	}
	return &project, nil
}

func (r *projectRepository) Update(project *models.Project) error {
	return r.db.Save(project).Error
}

func (r *projectRepository) CountByStatus() (int64, int64, int64, error) {
	var total, active, archived int64
	if err := r.db.Model(&models.Project{}).Count(&total).Error; err != nil {
		return 0, 0, 0, err
	}
	if err := r.db.Model(&models.Project{}).Where("status = ?", models.ProjectStatusActive).Count(&active).Error; err != nil {
		return 0, 0, 0, err
	}
	if err := r.db.Model(&models.Project{}).Where("status = ?", models.ProjectStatusArchived).Count(&archived).Error; err != nil {
		return 0, 0, 0, err
	}
	return total, active, archived, nil
}

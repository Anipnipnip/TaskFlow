package migrations

import (
	"log"

	"taskflow/project-service/internal/models"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

func strPtr(s string) *string {
	return &s
}

// RunMigrations runs GORM AutoMigrate for Project models.
func RunMigrations(db *gorm.DB) error {
	return db.AutoMigrate(&models.Project{})
}

// SeedProjects inserts initial sample projects if none exist.
func SeedProjects(db *gorm.DB) error {
	var count int64
	if err := db.Model(&models.Project{}).Count(&count).Error; err != nil {
		return err
	}
	if count > 0 {
		return nil
	}

	projects := []models.Project{
		{
			ID:          uuid.MustParse("11111111-1111-1111-1111-111111111111"),
			Name:        "TaskFlow Platform",
			Description: strPtr("Core microservices task management platform development and UI polish."),
			Status:      models.ProjectStatusActive,
			Color:       strPtr("#3B82F6"),
		},
		{
			ID:          uuid.MustParse("22222222-2222-2222-2222-222222222222"),
			Name:        "Mobile Companion App",
			Description: strPtr("Cross-platform mobile client for quick task updates on the go."),
			Status:      models.ProjectStatusActive,
			Color:       strPtr("#10B981"),
		},
		{
			ID:          uuid.MustParse("33333333-3333-3333-3333-333333333333"),
			Name:        "Customer Portal Redesign",
			Description: strPtr("Modernize customer dashboard, onboarding flow, and self-service docs."),
			Status:      models.ProjectStatusActive,
			Color:       strPtr("#8B5CF6"),
		},
		{
			ID:          uuid.MustParse("44444444-4444-4444-4444-444444444444"),
			Name:        "Legacy Data Migration",
			Description: strPtr("Completed migration of legacy spreadsheets into structured databases."),
			Status:      models.ProjectStatusArchived,
			Color:       strPtr("#6B7280"),
		},
	}

	for _, p := range projects {
		if err := db.Create(&p).Error; err != nil {
			return err
		}
	}

	log.Printf("Seeded %d sample projects into project_db", len(projects))
	return nil
}

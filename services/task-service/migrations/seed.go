package migrations

import (
	"log"
	"time"

	"taskflow/task-service/internal/models"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

func strPtr(s string) *string {
	return &s
}

func timePtr(t time.Time) *time.Time {
	return &t
}

// RunMigrations runs GORM AutoMigrate for Task models.
func RunMigrations(db *gorm.DB) error {
	return db.AutoMigrate(&models.Task{})
}

// SeedTasks inserts initial sample tasks if none exist.
func SeedTasks(db *gorm.DB) error {
	var count int64
	if err := db.Model(&models.Task{}).Count(&count).Error; err != nil {
		return err
	}
	if count > 0 {
		return nil
	}

	now := time.Now()
	p1 := uuid.MustParse("11111111-1111-1111-1111-111111111111")
	p2 := uuid.MustParse("22222222-2222-2222-2222-222222222222")
	p3 := uuid.MustParse("33333333-3333-3333-3333-333333333333")
	p4 := uuid.MustParse("44444444-4444-4444-4444-444444444444")

	tasks := []models.Task{
		{
			ID:          uuid.MustParse("aaaa1111-1111-1111-1111-111111111111"),
			ProjectID:   p1,
			Title:       "Design API Gateway routing and error envelopes",
			Description: strPtr("Implement consistent JSON responses, CORS, and service timeouts."),
			Status:      models.TaskStatusDone,
			Priority:    models.TaskPriorityHigh,
			DueDate:     timePtr(now.Add(24 * time.Hour)),
		},
		{
			ID:          uuid.MustParse("aaaa2222-2222-2222-2222-222222222222"),
			ProjectID:   p1,
			Title:       "Implement Kanban drag-and-drop board",
			Description: strPtr("Allow dragging task cards between Todo, In Progress, and Done."),
			Status:      models.TaskStatusInProgress,
			Priority:    models.TaskPriorityHigh,
			DueDate:     timePtr(now.Add(48 * time.Hour)),
		},
		{
			ID:          uuid.MustParse("aaaa3333-3333-3333-3333-333333333333"),
			ProjectID:   p1,
			Title:       "Write integration tests for service validation",
			Description: strPtr("Verify Task Service rejects tasks targeting archived projects."),
			Status:      models.TaskStatusTodo,
			Priority:    models.TaskPriorityMedium,
			DueDate:     timePtr(now.Add(72 * time.Hour)),
		},
		{
			ID:          uuid.MustParse("bbbb1111-1111-1111-1111-111111111111"),
			ProjectID:   p2,
			Title:       "Set up push notification prototypes",
			Description: strPtr("Test local notification scheduling for upcoming task deadlines."),
			Status:      models.TaskStatusTodo,
			Priority:    models.TaskPriorityLow,
			DueDate:     timePtr(now.Add(96 * time.Hour)),
		},
		{
			ID:          uuid.MustParse("bbbb2222-2222-2222-2222-222222222222"),
			ProjectID:   p2,
			Title:       "Optimize offline task cache sync",
			Description: strPtr("Ensure pending status changes sync reliably once online."),
			Status:      models.TaskStatusInProgress,
			Priority:    models.TaskPriorityMedium,
			DueDate:     timePtr(now.Add(5 * 24 * time.Hour)),
		},
		{
			ID:          uuid.MustParse("cccc1111-1111-1111-1111-111111111111"),
			ProjectID:   p3,
			Title:       "Audit accessibility contrast across dashboard cards",
			Description: strPtr("Verify WCAG AA contrast on badges, buttons, and charts."),
			Status:      models.TaskStatusDone,
			Priority:    models.TaskPriorityMedium,
			DueDate:     timePtr(now.Add(-24 * time.Hour)),
		},
		{
			ID:          uuid.MustParse("cccc2222-2222-2222-2222-222222222222"),
			ProjectID:   p3,
			Title:       "Build interactive onboarding checklist",
			Description: strPtr("Guide new users through creating their first project and task."),
			Status:      models.TaskStatusTodo,
			Priority:    models.TaskPriorityHigh,
			DueDate:     timePtr(now.Add(7 * 24 * time.Hour)),
		},
		{
			ID:          uuid.MustParse("dddd1111-1111-1111-1111-111111111111"),
			ProjectID:   p4,
			Title:       "Export final legacy CSV archive",
			Description: strPtr("Historical task belonging to an archived project."),
			Status:      models.TaskStatusDone,
			Priority:    models.TaskPriorityLow,
			DueDate:     timePtr(now.Add(-7 * 24 * time.Hour)),
		},
	}

	for _, t := range tasks {
		if err := db.Create(&t).Error; err != nil {
			return err
		}
	}

	log.Printf("Seeded %d sample tasks into task_db", len(tasks))
	return nil
}

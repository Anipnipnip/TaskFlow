package main

import (
	"log"

	"taskflow/task-service/internal/clients"
	"taskflow/task-service/internal/config"
	"taskflow/task-service/internal/handlers"
	"taskflow/task-service/internal/repositories"
	"taskflow/task-service/internal/services"
	"taskflow/task-service/migrations"

	"github.com/gin-gonic/gin"
	"github.com/glebarez/sqlite"
	"gorm.io/gorm"
)

func main() {
	cfg := config.Load()

	db, err := gorm.Open(sqlite.Open("task.db"), &gorm.Config{})
	if err != nil {
		log.Fatalf("Failed to connect to task_db: %v", err)
	}

	if err := migrations.RunMigrations(db); err != nil {
		log.Fatalf("Failed to run task migrations: %v", err)
	}

	if err := migrations.SeedTasks(db); err != nil {
		log.Fatalf("Failed to seed tasks: %v", err)
	}

	projectClient := clients.NewProjectClient(cfg.ProjectServiceURL)
	repo := repositories.NewTaskRepository(db)
	svc := services.NewTaskService(repo, projectClient)
	handler := handlers.NewTaskHandler(svc)

	router := gin.Default()
	handler.RegisterRoutes(router)

	log.Printf("Task Service listening on port %s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Task Service failed to start: %v", err)
	}
}

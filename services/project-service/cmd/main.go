package main

import (
	"log"

	"taskflow/project-service/internal/config"
	"taskflow/project-service/internal/handlers"
	"taskflow/project-service/internal/repositories"
	"taskflow/project-service/internal/services"
	"taskflow/project-service/migrations"

	"github.com/gin-gonic/gin"
	"github.com/glebarez/sqlite"
	"gorm.io/gorm"
)

func main() {
	cfg := config.Load()

	db, err := gorm.Open(sqlite.Open("project.db"), &gorm.Config{})
	if err != nil {
		log.Fatalf("Failed to connect to project_db: %v", err)
	}

	if err := migrations.RunMigrations(db); err != nil {
		log.Fatalf("Failed to run project migrations: %v", err)
	}

	if err := migrations.SeedProjects(db); err != nil {
		log.Fatalf("Failed to seed projects: %v", err)
	}

	repo := repositories.NewProjectRepository(db)
	svc := services.NewProjectService(repo)
	handler := handlers.NewProjectHandler(svc)

	router := gin.Default()
	handler.RegisterRoutes(router)

	log.Printf("Project Service listening on port %s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("Project Service failed to start: %v", err)
	}
}

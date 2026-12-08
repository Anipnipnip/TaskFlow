package config

import (
	"os"

	"github.com/joho/godotenv"
)

// Config holds the configuration for the Task Service.
type Config struct {
	Port              string
	DatabaseURL       string
	ProjectServiceURL string
}

// Load reads environment variables into Config.
func Load() Config {
	_ = godotenv.Load()

	port := os.Getenv("PORT")
	if port == "" {
		port = "8081"
	}

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://postgres:postgres@localhost:5432/task_db?sslmode=disable"
	}

	projectServiceURL := os.Getenv("PROJECT_SERVICE_URL")
	if projectServiceURL == "" {
		projectServiceURL = "http://localhost:8082"
	}

	return Config{
		Port:              port,
		DatabaseURL:       dbURL,
		ProjectServiceURL: projectServiceURL,
	}
}

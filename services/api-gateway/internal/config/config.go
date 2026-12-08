package config

import (
	"os"

	"github.com/joho/godotenv"
)

// Config holds API Gateway configuration.
type Config struct {
	Port              string
	TaskServiceURL    string
	ProjectServiceURL string
	FrontendURL       string
}

// Load reads environment variables into Config.
func Load() Config {
	_ = godotenv.Load()

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	taskURL := os.Getenv("TASK_SERVICE_URL")
	if taskURL == "" {
		taskURL = "http://localhost:8081"
	}

	projectURL := os.Getenv("PROJECT_SERVICE_URL")
	if projectURL == "" {
		projectURL = "http://localhost:8082"
	}

	frontendURL := os.Getenv("FRONTEND_URL")
	if frontendURL == "" {
		frontendURL = "http://localhost:5173"
	}

	return Config{
		Port:              port,
		TaskServiceURL:    taskURL,
		ProjectServiceURL: projectURL,
		FrontendURL:       frontendURL,
	}
}

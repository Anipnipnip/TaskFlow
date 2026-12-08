package config

import (
	"os"

	"github.com/joho/godotenv"
)

// Config holds the configuration for the Project Service.
type Config struct {
	Port        string
	DatabaseURL string
}

// Load reads environment variables (and optional .env file) into Config.
func Load() Config {
	_ = godotenv.Load()

	port := os.Getenv("PORT")
	if port == "" {
		port = "8082"
	}

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://postgres:postgres@localhost:5432/project_db?sslmode=disable"
	}

	return Config{
		Port:        port,
		DatabaseURL: dbURL,
	}
}

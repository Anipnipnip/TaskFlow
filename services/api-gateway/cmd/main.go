package main

import (
	"log"
	"time"

	"taskflow/api-gateway/internal/clients"
	"taskflow/api-gateway/internal/config"
	"taskflow/api-gateway/internal/handlers"
	"taskflow/api-gateway/internal/middleware"
	"taskflow/api-gateway/internal/routes"

	"github.com/gin-gonic/gin"
)

func main() {
	cfg := config.Load()

	client := clients.NewServiceClient(5 * time.Second)
	handler := handlers.NewGatewayHandler(client, cfg.TaskServiceURL, cfg.ProjectServiceURL)

	router := gin.New()
	router.Use(gin.Logger())
	router.Use(gin.Recovery())
	router.Use(middleware.CORS(cfg.FrontendURL))
	router.Use(middleware.RequestTimeout(10 * time.Second))

	routes.RegisterRoutes(router, handler)

	log.Printf("API Gateway listening on port %s", cfg.Port)
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Fatalf("API Gateway failed to start: %v", err)
	}
}

package routes

import (
	"taskflow/api-gateway/internal/handlers"

	"github.com/gin-gonic/gin"
)

// RegisterRoutes configures all public API Gateway routes.
func RegisterRoutes(router *gin.Engine, h *handlers.GatewayHandler) {
	router.GET("/health", h.HealthCheck)

	api := router.Group("/api")
	{
		api.GET("/dashboard/stats", h.GetDashboardStats)

		projects := api.Group("/projects")
		{
			projects.GET("", h.ProxyToProjectService)
			projects.GET("/:id", h.ProxyToProjectService)
			projects.POST("", h.ProxyToProjectService)
			projects.PUT("/:id", h.ProxyToProjectService)
			projects.DELETE("/:id", h.ProxyToProjectService)
		}

		tasks := api.Group("/tasks")
		{
			tasks.GET("", h.ProxyToTaskService)
			tasks.GET("/:id", h.ProxyToTaskService)
			tasks.POST("", h.ProxyToTaskService)
			tasks.PUT("/:id", h.ProxyToTaskService)
			tasks.PATCH("/:id/status", h.ProxyToTaskService)
			tasks.DELETE("/:id", h.ProxyToTaskService)
		}
	}
}

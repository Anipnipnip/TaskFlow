package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

// APIResponse is the standard JSON response envelope.
type APIResponse struct {
	Success bool        `json:"success"`
	Data    interface{} `json:"data"`
	Message string      `json:"message"`
}

func respondSuccess(c *gin.Context, statusCode int, data interface{}, message string) {
	c.JSON(statusCode, APIResponse{
		Success: true,
		Data:    data,
		Message: message,
	})
}

func respondError(c *gin.Context, statusCode int, message string) {
	c.JSON(statusCode, APIResponse{
		Success: false,
		Data:    nil,
		Message: message,
	})
}

// HealthCheck responds with service health status.
func HealthCheck(c *gin.Context) {
	respondSuccess(c, http.StatusOK, gin.H{"service": "project-service", "status": "up"}, "Project Service is healthy")
}

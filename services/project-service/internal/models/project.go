package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

const (
	ProjectStatusActive   = "Active"
	ProjectStatusArchived = "Archived"
)

// Project represents a project managed by the Project Service.
type Project struct {
	ID          uuid.UUID `gorm:"type:uuid;primaryKey" json:"id"`
	Name        string    `gorm:"type:varchar(255);not null" json:"name"`
	Description *string   `gorm:"type:text" json:"description"`
	Status      string    `gorm:"type:varchar(30);not null;default:'Active'" json:"status"`
	Color       *string   `gorm:"type:varchar(30)" json:"color"`
	CreatedAt   time.Time `gorm:"not null" json:"createdAt"`
	UpdatedAt   time.Time `gorm:"not null" json:"updatedAt"`
}

// BeforeCreate ensures a UUID is assigned if none is provided.
func (p *Project) BeforeCreate(tx *gorm.DB) error {
	if p.ID == uuid.Nil {
		p.ID = uuid.New()
	}
	if p.Status == "" {
		p.Status = ProjectStatusActive
	}
	return nil
}

// IsValidStatus checks whether the given status is supported.
func IsValidStatus(status string) bool {
	return status == ProjectStatusActive || status == ProjectStatusArchived
}

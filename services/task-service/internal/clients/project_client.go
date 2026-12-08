package clients

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"time"

	"github.com/google/uuid"
)

var (
	ErrProjectServiceUnavailable = errors.New("project service unavailable")
)

// ProjectValidationResponse represents the validation payload from Project Service.
type ProjectValidationResponse struct {
	Valid  bool `json:"valid"`
	Exists bool `json:"exists"`
	Active bool `json:"active"`
}

type projectValidationEnvelope struct {
	Success bool                       `json:"success"`
	Data    *ProjectValidationResponse `json:"data"`
	Message string                     `json:"message"`
}

// ProjectClient defines communication with the Project Service.
type ProjectClient interface {
	ValidateProject(ctx context.Context, projectID uuid.UUID) (*ProjectValidationResponse, error)
}

type httpProjectClient struct {
	baseURL    string
	httpClient *http.Client
}

// NewProjectClient creates a ProjectClient with a 5-second timeout.
func NewProjectClient(baseURL string) ProjectClient {
	return &httpProjectClient{
		baseURL: baseURL,
		httpClient: &http.Client{
			Timeout: 5 * time.Second,
		},
	}
}

func (c *httpProjectClient) ValidateProject(ctx context.Context, projectID uuid.UUID) (*ProjectValidationResponse, error) {
	url := fmt.Sprintf("%s/internal/projects/%s/validate", c.baseURL, projectID.String())
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, err
	}

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("%w: %v", ErrProjectServiceUnavailable, err)
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 500 {
		return nil, fmt.Errorf("%w: status %d", ErrProjectServiceUnavailable, resp.StatusCode)
	}

	var env projectValidationEnvelope
	if err := json.NewDecoder(resp.Body).Decode(&env); err != nil {
		return nil, fmt.Errorf("failed to decode project validation response: %w", err)
	}

	if !env.Success || env.Data == nil {
		return &ProjectValidationResponse{Valid: false, Exists: false, Active: false}, nil
	}

	return env.Data, nil
}

package clients

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"time"
)

var (
	ErrServiceUnavailable = errors.New("downstream service unavailable")
	ErrGatewayTimeout     = errors.New("downstream service timed out")
)

// APIEnvelope matches the standard JSON response format across services.
type APIEnvelope struct {
	Success bool            `json:"success"`
	Data    json.RawMessage `json:"data"`
	Message string          `json:"message"`
}

// ServiceClient handles HTTP communication with backend microservices.
type ServiceClient struct {
	httpClient *http.Client
}

// NewServiceClient creates a ServiceClient with a 5-second timeout.
func NewServiceClient(timeout time.Duration) *ServiceClient {
	return &ServiceClient{
		httpClient: &http.Client{
			Timeout: timeout,
		},
	}
}

// Forward proxies an HTTP request to a downstream service and returns its status code, content type, and body.
func (c *ServiceClient) Forward(ctx context.Context, method, targetURL string, body io.Reader, contentType string) (int, string, []byte, error) {
	req, err := http.NewRequestWithContext(ctx, method, targetURL, body)
	if err != nil {
		return 0, "", nil, err
	}
	if contentType != "" {
		req.Header.Set("Content-Type", contentType)
	}

	resp, err := c.httpClient.Do(req)
	if err != nil {
		if errors.Is(err, context.DeadlineExceeded) {
			return 0, "", nil, fmt.Errorf("%w: %v", ErrGatewayTimeout, err)
		}
		return 0, "", nil, fmt.Errorf("%w: %v", ErrServiceUnavailable, err)
	}
	defer resp.Body.Close()

	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		return 0, "", nil, err
	}

	respContentType := resp.Header.Get("Content-Type")
	if respContentType == "" {
		respContentType = "application/json"
	}

	return resp.StatusCode, respContentType, respBody, nil
}

// FetchData calls a downstream GET endpoint and decodes the envelope's Data field into target.
func (c *ServiceClient) FetchData(ctx context.Context, targetURL string, target interface{}) error {
	statusCode, _, body, err := c.Forward(ctx, http.MethodGet, targetURL, nil, "")
	if err != nil {
		return err
	}
	if statusCode >= 500 {
		return fmt.Errorf("%w: upstream returned status %d", ErrServiceUnavailable, statusCode)
	}

	var env APIEnvelope
	if err := json.Unmarshal(body, &env); err != nil {
		return fmt.Errorf("invalid JSON response from upstream: %w", err)
	}
	if !env.Success {
		return fmt.Errorf("upstream error: %s", env.Message)
	}

	if target != nil && len(env.Data) > 0 {
		if err := json.Unmarshal(env.Data, target); err != nil {
			return fmt.Errorf("failed to decode upstream data: %w", err)
		}
	}
	return nil
}

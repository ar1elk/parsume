package parsume

import "fmt"

// ParsumeError represents an API error response from the Parsume API.
type ParsumeError struct {
	StatusCode int    `json:"statusCode"`
	Message    string `json:"message"`
	ErrorType  string `json:"error"`
}

func (e *ParsumeError) Error() string {
	return fmt.Sprintf("parsume API error %d: %s", e.StatusCode, e.Message)
}

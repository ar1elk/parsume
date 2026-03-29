package cheetahres

import "fmt"

// CheetahResError represents an API error response from the Cheetah-Res API.
type CheetahResError struct {
	StatusCode int    `json:"statusCode"`
	Message    string `json:"message"`
	ErrorType  string `json:"error"`
}

func (e *CheetahResError) Error() string {
	return fmt.Sprintf("cheetah-res API error %d: %s", e.StatusCode, e.Message)
}

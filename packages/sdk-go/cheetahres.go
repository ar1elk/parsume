// Package cheetahres provides the official Go SDK for the Cheetah-Res resume analysis API.
//
// Create a client with NewClient and call Parse, Match, Gaps, or Score to analyze resumes.
// File inputs accept a file path (string), io.Reader, or []byte.
//
//	client := cheetahres.NewClient("cr_live_xxx")
//	parsed, err := client.Parse(ctx, "resume.pdf")
package cheetahres

import "net/http"

const (
	// DefaultBaseURL is the production API base URL.
	DefaultBaseURL = "https://api.cheetah-res.com"

	parseEndpoint = "/resume/parse"
	matchEndpoint = "/resume/match"
	gapsEndpoint  = "/resume/gaps"
	scoreEndpoint = "/resume/score"

	resumeFieldName         = "resume"
	jobDescriptionFieldName = "job_description"
	authHeader              = "Authorization"
	bearerPrefix            = "Bearer"
	defaultFilename         = "resume.pdf"

	apiKeyRequired   = "cheetahres: apiKey is required"
	unknownError     = "Unknown error"
	unknownErrorType = "UnknownError"

	httpErrorThreshold = 400
)

// Option configures the Client.
type Option func(*Client)

// WithBaseURL sets a custom API base URL. Useful for testing or self-hosted deployments.
func WithBaseURL(url string) Option {
	return func(c *Client) {
		c.baseURL = url
	}
}

// WithHTTPClient sets a custom http.Client for requests.
func WithHTTPClient(httpClient *http.Client) Option {
	return func(c *Client) {
		c.httpClient = httpClient
	}
}

// NewClient creates a new Cheetah-Res API client.
// Panics if apiKey is empty.
func NewClient(apiKey string, opts ...Option) *Client {
	if apiKey == "" {
		panic(apiKeyRequired)
	}

	c := &Client{
		apiKey:     apiKey,
		baseURL:    DefaultBaseURL,
		httpClient: http.DefaultClient,
	}

	for _, opt := range opts {
		opt(c)
	}

	// Strip trailing slashes from base URL
	for len(c.baseURL) > 0 && c.baseURL[len(c.baseURL)-1] == '/' {
		c.baseURL = c.baseURL[:len(c.baseURL)-1]
	}

	return c
}

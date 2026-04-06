// Package parsume provides the official Go SDK for the Parsume resume analysis API.
//
// Create a client with NewClient and call Parse, Match, Gaps, or Score to analyze resumes.
// File inputs are created with FileFromPath, FileFromReader, or FileFromBytes.
// Each FileInput is single-use and must not be reused across multiple API calls.
//
//	client, err := parsume.NewClient("parsume_xxx")
//	if err != nil {
//	    log.Fatal(err)
//	}
//	parsed, err := client.Parse(ctx, parsume.FileFromPath("resume.pdf"))
package parsume

import (
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"
)

const (
	// DefaultBaseURL is the production API base URL.
	DefaultBaseURL = "https://api.parsume.com"

	// Version is the SDK version, used in the User-Agent header.
	Version = "0.1.0"

	parseEndpoint = "/resume/parse"
	matchEndpoint = "/resume/match"
	gapsEndpoint  = "/resume/gaps"
	scoreEndpoint = "/resume/score"

	resumeFieldName         = "resume"
	jobDescriptionFieldName = "job_description"
	authHeader              = "Authorization"
	bearerPrefix            = "Bearer"
	defaultFilename         = "resume.pdf"
	userAgent               = "parsume-go/" + Version

	unknownError     = "Unknown error"
	unknownErrorType = "UnknownError"

	httpErrorThreshold = 400

	// maxResponseSize limits response body reads to 10 MiB to prevent OOM.
	maxResponseSize = 10 << 20

	// defaultTimeout is the HTTP client timeout when no custom client is provided.
	defaultTimeout = 60 * time.Second
)

// allowedMIMETypes maps supported file extensions to their MIME types.
// Hardcoded to avoid relying on the OS MIME database, which varies across environments.
var allowedMIMETypes = map[string]string{
	".pdf":  "application/pdf",
	".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}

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

// defaultHTTPClient is used when no custom client is provided.
// Unlike http.DefaultClient, it has a sensible timeout to prevent hanging requests.
var defaultHTTPClient = &http.Client{Timeout: defaultTimeout}

// NewClient creates a new Parsume API client.
// Returns an error if apiKey is empty or baseURL is insecure.
func NewClient(apiKey string, opts ...Option) (*Client, error) {
	if apiKey == "" {
		return nil, errors.New("parsume: apiKey is required")
	}

	c := &Client{
		apiKey:     apiKey,
		baseURL:    DefaultBaseURL,
		httpClient: defaultHTTPClient,
	}

	for _, opt := range opts {
		opt(c)
	}

	// Strip trailing slashes from base URL
	c.baseURL = strings.TrimRight(c.baseURL, "/")

	// Reject non-TLS URLs for non-localhost endpoints
	if strings.HasPrefix(c.baseURL, "http://") {
		host := strings.TrimPrefix(c.baseURL, "http://")
		if !strings.HasPrefix(host, "localhost") && !strings.HasPrefix(host, "127.0.0.1") {
			return nil, fmt.Errorf("parsume: baseURL must use HTTPS for non-localhost endpoints (got %q)", c.baseURL)
		}
	}

	return c, nil
}

// String returns a safe string representation of the client that redacts the API key.
func (c *Client) String() string {
	return fmt.Sprintf("parsume.Client{baseURL: %q}", c.baseURL)
}

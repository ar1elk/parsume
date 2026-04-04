package parsume

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"mime"
	"mime/multipart"
	"net/http"
	"net/textproto"
	"os"
	"path/filepath"
)

// Client is the Parsume API client.
type Client struct {
	apiKey     string
	baseURL    string
	httpClient *http.Client
}

// Parse extracts structured data from a resume file.
// file accepts a file path (string), io.Reader, or []byte.
func (c *Client) Parse(ctx context.Context, file any) (*ParseResponse, error) {
	var result ParseResponse
	if err := c.post(ctx, parseEndpoint, file, "", &result); err != nil {
		return nil, err
	}
	return &result, nil
}

// Match scores a resume against a job description.
// file accepts a file path (string), io.Reader, or []byte.
func (c *Client) Match(ctx context.Context, file any, jobDescription string) (*MatchResponse, error) {
	var result MatchResponse
	if err := c.post(ctx, matchEndpoint, file, jobDescription, &result); err != nil {
		return nil, err
	}
	return &result, nil
}

// Gaps identifies skill gaps between a resume and a job description.
// file accepts a file path (string), io.Reader, or []byte.
func (c *Client) Gaps(ctx context.Context, file any, jobDescription string) (*GapsResponse, error) {
	var result GapsResponse
	if err := c.post(ctx, gapsEndpoint, file, jobDescription, &result); err != nil {
		return nil, err
	}
	return &result, nil
}

// Score evaluates resume quality and ATS readiness.
// file accepts a file path (string), io.Reader, or []byte.
func (c *Client) Score(ctx context.Context, file any) (*ScoreResponse, error) {
	var result ScoreResponse
	if err := c.post(ctx, scoreEndpoint, file, "", &result); err != nil {
		return nil, err
	}
	return &result, nil
}

func (c *Client) post(ctx context.Context, endpoint string, file any, jobDescription string, result any) error {
	pr, pw := io.Pipe()
	writer := multipart.NewWriter(pw)

	// Resolve file input
	var (
		reader   io.Reader
		filename string
		closer   io.Closer
	)

	switch f := file.(type) {
	case string:
		opened, err := os.Open(f)
		if err != nil {
			pw.Close()
			return fmt.Errorf("parsume: failed to open file %q: %w", f, err)
		}
		reader = opened
		filename = filepath.Base(f)
		closer = opened
	case []byte:
		reader = bytes.NewReader(f)
		filename = defaultFilename
	case io.Reader:
		reader = f
		filename = defaultFilename
	default:
		pw.Close()
		return fmt.Errorf("parsume: unsupported file type %T; expected string, io.Reader, or []byte", file)
	}

	// Write multipart body in a goroutine to stream via pipe
	go func() {
		defer pw.Close()
		if closer != nil {
			defer closer.Close()
		}

		mimeType := mime.TypeByExtension(filepath.Ext(filename))
		if mimeType == "" {
			mimeType = "application/octet-stream"
		}
		h := make(textproto.MIMEHeader)
		h.Set("Content-Disposition", fmt.Sprintf(`form-data; name=%q; filename=%q`, resumeFieldName, filename))
		h.Set("Content-Type", mimeType)
		part, err := writer.CreatePart(h)
		if err != nil {
			pw.CloseWithError(err)
			return
		}

		if _, err := io.Copy(part, reader); err != nil {
			pw.CloseWithError(err)
			return
		}

		if jobDescription != "" {
			if err := writer.WriteField(jobDescriptionFieldName, jobDescription); err != nil {
				pw.CloseWithError(err)
				return
			}
		}

		if err := writer.Close(); err != nil {
			pw.CloseWithError(err)
			return
		}
	}()

	url := c.baseURL + endpoint
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, pr)
	if err != nil {
		return fmt.Errorf("parsume: failed to create request: %w", err)
	}

	req.Header.Set(authHeader, bearerPrefix+" "+c.apiKey)
	req.Header.Set("Content-Type", writer.FormDataContentType())

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return fmt.Errorf("parsume: request failed: %w", err)
	}
	defer resp.Body.Close()

	// Limit response body to 10 MB to prevent OOM from malicious servers
	const maxResponseSize = 10 << 20
	body, err := io.ReadAll(io.LimitReader(resp.Body, maxResponseSize))
	if err != nil {
		return fmt.Errorf("parsume: failed to read response: %w", err)
	}

	if resp.StatusCode >= httpErrorThreshold {
		var apiErr ParsumeError
		if jsonErr := json.Unmarshal(body, &apiErr); jsonErr != nil {
			return &ParsumeError{
				StatusCode: resp.StatusCode,
				Message:    unknownError,
				ErrorType:  unknownErrorType,
			}
		}
		apiErr.StatusCode = resp.StatusCode
		return &apiErr
	}

	if err := json.Unmarshal(body, result); err != nil {
		return fmt.Errorf("parsume: failed to decode response: %w", err)
	}

	return nil
}

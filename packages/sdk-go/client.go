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

// FileInput represents a resume file to be sent to the API.
// Create one using FileFromPath, FileFromReader, or FileFromBytes.
type FileInput struct {
	reader   io.Reader
	filename string
	closer   io.Closer
}

// FileFromPath creates a FileInput from a file path.
// The file is opened lazily when the request is sent.
func FileFromPath(path string) FileInput {
	return FileInput{filename: path}
}

// FileFromReader creates a FileInput from an io.Reader.
// A filename with a valid extension (.pdf or .docx) must be provided for MIME type detection.
func FileFromReader(r io.Reader, filename string) FileInput {
	return FileInput{reader: r, filename: filename}
}

// FileFromBytes creates a FileInput from a byte slice.
// A filename with a valid extension (.pdf or .docx) must be provided for MIME type detection.
func FileFromBytes(data []byte, filename string) FileInput {
	return FileInput{reader: bytes.NewReader(data), filename: filename}
}

// Parse extracts structured data from a resume file.
func (c *Client) Parse(ctx context.Context, file FileInput) (*ParseResponse, error) {
	var result ParseResponse
	if err := c.post(ctx, parseEndpoint, file, "", &result); err != nil {
		return nil, err
	}
	return &result, nil
}

// Match scores a resume against a job description.
func (c *Client) Match(ctx context.Context, file FileInput, jobDescription string) (*MatchResponse, error) {
	var result MatchResponse
	if err := c.post(ctx, matchEndpoint, file, jobDescription, &result); err != nil {
		return nil, err
	}
	return &result, nil
}

// Gaps identifies skill gaps between a resume and a job description.
func (c *Client) Gaps(ctx context.Context, file FileInput, jobDescription string) (*GapsResponse, error) {
	var result GapsResponse
	if err := c.post(ctx, gapsEndpoint, file, jobDescription, &result); err != nil {
		return nil, err
	}
	return &result, nil
}

// Score evaluates resume quality and ATS readiness.
func (c *Client) Score(ctx context.Context, file FileInput) (*ScoreResponse, error) {
	var result ScoreResponse
	if err := c.post(ctx, scoreEndpoint, file, "", &result); err != nil {
		return nil, err
	}
	return &result, nil
}

// resolveFile prepares the FileInput for reading, opening the file if it's a path-only input.
func (f *FileInput) resolve() error {
	if f.reader != nil {
		return nil
	}
	// Path-only input: open the file
	opened, err := os.Open(f.filename)
	if err != nil {
		return fmt.Errorf("parsume: failed to open file %q: %w", f.filename, err)
	}
	f.reader = opened
	f.closer = opened
	f.filename = filepath.Base(f.filename)
	return nil
}

// detectMIMEType returns the MIME type for the file's extension, or an error if unknown.
func detectMIMEType(filename string) (string, error) {
	mimeType := mime.TypeByExtension(filepath.Ext(filename))
	if mimeType == "" {
		return "", fmt.Errorf("parsume: unsupported file extension %q; expected .pdf or .docx", filepath.Ext(filename))
	}
	return mimeType, nil
}

// writeMultipartBody streams the multipart form data to the pipe writer.
func writeMultipartBody(pw *io.PipeWriter, writer *multipart.Writer, file *FileInput, jobDescription string) {
	defer pw.Close()
	if file.closer != nil {
		defer file.closer.Close()
	}

	mimeType, err := detectMIMEType(file.filename)
	if err != nil {
		pw.CloseWithError(err)
		return
	}

	h := make(textproto.MIMEHeader)
	h.Set("Content-Disposition", fmt.Sprintf(`form-data; name=%q; filename=%q`, resumeFieldName, file.filename))
	h.Set("Content-Type", mimeType)
	part, err := writer.CreatePart(h)
	if err != nil {
		pw.CloseWithError(err)
		return
	}

	if _, err := io.Copy(part, file.reader); err != nil {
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
}

// decodeResponse reads the response body and unmarshals it into result, or returns a ParsumeError.
func decodeResponse(resp *http.Response, result interface{}) error {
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

func (c *Client) post(ctx context.Context, endpoint string, file FileInput, jobDescription string, result interface{}) error {
	if err := file.resolve(); err != nil {
		return err
	}

	pr, pw := io.Pipe()
	writer := multipart.NewWriter(pw)

	go writeMultipartBody(pw, writer, &file, jobDescription)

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

	return decodeResponse(resp, result)
}

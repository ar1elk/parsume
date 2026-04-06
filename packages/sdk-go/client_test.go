package parsume

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// --- Test fixtures ---

func parseFixture() ParseResponse {
	name := "Jane Smith"
	email := "jane@example.com"
	seniority := SenioritySenior
	years := 6.0
	return ParseResponse{
		PersonalInfo: &PersonalInfo{
			FullName: &name,
			Email:    &email,
		},
		Experience: []Experience{
			{
				Company:      strPtr("TechCorp"),
				Title:        strPtr("Senior Engineer"),
				Achievements: []string{"Led team of 5"},
				Technologies: []string{"Go", "Python"},
			},
		},
		Education: []Education{
			{
				Institution: strPtr("MIT"),
				Degree:      strPtr("B.S."),
			},
		},
		Skills: &Skills{
			Technical: []string{"Go", "Python"},
			Languages: []string{"JavaScript"},
		},
		TotalYearsExperience: &years,
		SeniorityLevel:       &seniority,
	}
}

func matchFixture() MatchResponse {
	return MatchResponse{
		OverallScore: 85,
		Verdict:      VerdictGoodMatch,
		Summary:      "Strong candidate",
		Breakdown: MatchBreakdown{
			Skills: SkillsMatch{
				Score:                  90,
				MatchedSkills:          []string{"Go"},
				MissingRequiredSkills:  []string{"Rust"},
				MissingPreferredSkills: []string{},
			},
			Experience: ExperienceMatch{
				Score:         80,
				RelevantRoles: []string{"Senior Engineer"},
				Notes:         "Good fit",
			},
			Education: EducationMatch{Score: 85, Notes: "Meets requirements"},
			Industry:  IndustryMatch{Score: 80, Notes: "Relevant"},
		},
		Strengths:      []string{"Technical depth"},
		Weaknesses:     []string{"Missing Rust"},
		Recommendation: "Proceed to interview",
	}
}

func gapsFixture() GapsResponse {
	return GapsResponse{
		TotalGapScore: 75,
		Summary:       "Minor gaps",
		CriticalGaps: []CriticalGap{
			{
				Skill:                "Kubernetes",
				Importance:           ImportanceRequired,
				CandidateLevel:       CandidateLevelBeginner,
				RequiredLevel:        RequiredLevelAdvanced,
				HowToBridge:          "Online course",
				EstimatedTimeToLearn: "3 months",
				Resources:            []string{"k8s.io"},
			},
		},
		NiceToHaveGaps:       []NiceToHaveGap{},
		ExperienceGaps:       []ExperienceGap{},
		StrengthsToHighlight: []string{"Go expertise"},
		OverallReadiness:     Readiness1To3Months,
		ActionPlan:           []string{"Learn Kubernetes"},
	}
}

func scoreFixture() ScoreResponse {
	return ScoreResponse{
		OverallScore: 82,
		Grade:        GradeB,
		ATSFriendly:  true,
		Summary:      "Good resume",
		SectionScores: SectionScores{
			ContactInfo:    SectionScore{Score: 90, Issues: []string{}},
			Summary:        SectionScore{Score: 80, Issues: []string{"Too long"}},
			WorkExperience: SectionScore{Score: 85, Issues: []string{}},
			Education:      SectionScore{Score: 90, Issues: []string{}},
			Skills:         SectionScore{Score: 75, Issues: []string{"Missing keywords"}},
			Formatting:     SectionScore{Score: 80, Issues: []string{}},
		},
		ATSIssues: []string{},
		Improvements: []Improvement{
			{
				Priority:   PriorityMedium,
				Section:    "skills",
				Issue:      "Missing keywords",
				Suggestion: "Add relevant keywords",
			},
		},
		Strengths:            []string{"Clear formatting"},
		KeywordsDetected:     []string{"Go", "Python"},
		EstimatedATSPassRate: 85,
	}
}

func strPtr(s string) *string { return &s }

// --- Mock server ---

func newMockServer(t *testing.T, fixtures map[string]any) *httptest.Server {
	t.Helper()
	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Verify auth header
		auth := r.Header.Get("Authorization")
		if auth == "" {
			writeError(w, http.StatusUnauthorized, "Missing Authorization header", "Unauthorized")
			return
		}

		fixture, ok := fixtures[r.URL.Path]
		if !ok {
			writeError(w, http.StatusNotFound, "Not found", "NotFound")
			return
		}

		// Check if fixture is an error response
		if errResp, ok := fixture.(*ParsumeError); ok {
			writeError(w, errResp.StatusCode, errResp.Message, errResp.ErrorType)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(fixture)
	}))
}

func writeError(w http.ResponseWriter, status int, message, errorType string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(map[string]any{
		"statusCode": status,
		"message":    message,
		"error":      errorType,
	})
}

func createTestFile(t *testing.T) string {
	t.Helper()
	dir := t.TempDir()
	path := filepath.Join(dir, "test-resume.pdf")
	if err := os.WriteFile(path, []byte("fake pdf content"), 0644); err != nil {
		t.Fatal(err)
	}
	return path
}

// newTestClient creates a client pointing at the given test server URL.
func newTestClient(t *testing.T, apiKey, baseURL string) *Client {
	t.Helper()
	client, err := NewClient(apiKey, WithBaseURL(baseURL))
	if err != nil {
		t.Fatalf("NewClient() error: %v", err)
	}
	return client
}

// --- Endpoint tests ---

func TestParse(t *testing.T) {
	fixture := parseFixture()
	srv := newMockServer(t, map[string]any{parseEndpoint: fixture})
	defer srv.Close()

	client := newTestClient(t, "parsume_test", srv.URL)
	result, err := client.Parse(context.Background(), FileFromBytes([]byte("fake pdf"), "resume.pdf"))
	if err != nil {
		t.Fatalf("Parse() error: %v", err)
	}

	if result.PersonalInfo == nil || *result.PersonalInfo.FullName != "Jane Smith" {
		t.Errorf("expected full_name 'Jane Smith', got %v", result.PersonalInfo)
	}
	if result.SeniorityLevel == nil || *result.SeniorityLevel != SenioritySenior {
		t.Errorf("expected seniority_level 'senior', got %v", result.SeniorityLevel)
	}
	if result.TotalYearsExperience == nil || *result.TotalYearsExperience != 6.0 {
		t.Errorf("expected total_years_experience 6.0, got %v", result.TotalYearsExperience)
	}
	if len(result.Experience) != 1 {
		t.Errorf("expected 1 experience entry, got %d", len(result.Experience))
	}
	if result.Skills == nil || len(result.Skills.Technical) != 2 {
		t.Errorf("expected 2 technical skills, got %v", result.Skills)
	}
}

func TestMatch(t *testing.T) {
	fixture := matchFixture()
	srv := newMockServer(t, map[string]any{matchEndpoint: fixture})
	defer srv.Close()

	client := newTestClient(t, "parsume_test", srv.URL)
	result, err := client.Match(context.Background(), FileFromBytes([]byte("fake pdf"), "resume.pdf"), "Senior Go developer needed")
	if err != nil {
		t.Fatalf("Match() error: %v", err)
	}

	if result.OverallScore != 85 {
		t.Errorf("expected overall_score 85, got %d", result.OverallScore)
	}
	if result.Verdict != VerdictGoodMatch {
		t.Errorf("expected verdict 'good_match', got %s", result.Verdict)
	}
	if result.Breakdown.Skills.Score != 90 {
		t.Errorf("expected skills score 90, got %d", result.Breakdown.Skills.Score)
	}
}

func TestGaps(t *testing.T) {
	fixture := gapsFixture()
	srv := newMockServer(t, map[string]any{gapsEndpoint: fixture})
	defer srv.Close()

	client := newTestClient(t, "parsume_test", srv.URL)
	result, err := client.Gaps(context.Background(), FileFromBytes([]byte("fake pdf"), "resume.pdf"), "Senior Go developer needed")
	if err != nil {
		t.Fatalf("Gaps() error: %v", err)
	}

	if result.TotalGapScore != 75 {
		t.Errorf("expected total_gap_score 75, got %d", result.TotalGapScore)
	}
	if result.OverallReadiness != Readiness1To3Months {
		t.Errorf("expected readiness '1_3_months', got %s", result.OverallReadiness)
	}
	if len(result.CriticalGaps) != 1 || result.CriticalGaps[0].Skill != "Kubernetes" {
		t.Errorf("expected 1 critical gap for Kubernetes, got %v", result.CriticalGaps)
	}
}

func TestScore(t *testing.T) {
	fixture := scoreFixture()
	srv := newMockServer(t, map[string]any{scoreEndpoint: fixture})
	defer srv.Close()

	client := newTestClient(t, "parsume_test", srv.URL)
	result, err := client.Score(context.Background(), FileFromBytes([]byte("fake pdf"), "resume.pdf"))
	if err != nil {
		t.Fatalf("Score() error: %v", err)
	}

	if result.OverallScore != 82 {
		t.Errorf("expected overall_score 82, got %d", result.OverallScore)
	}
	if result.Grade != GradeB {
		t.Errorf("expected grade 'B', got %s", result.Grade)
	}
	if !result.ATSFriendly {
		t.Error("expected ats_friendly true")
	}
	if result.EstimatedATSPassRate != 85 {
		t.Errorf("expected estimated_ats_pass_rate 85, got %d", result.EstimatedATSPassRate)
	}
	if len(result.Improvements) != 1 || result.Improvements[0].Priority != PriorityMedium {
		t.Errorf("expected 1 medium priority improvement, got %v", result.Improvements)
	}
}

// --- File input type tests ---

func TestFileInputPath(t *testing.T) {
	fixture := parseFixture()
	srv := newMockServer(t, map[string]any{parseEndpoint: fixture})
	defer srv.Close()

	path := createTestFile(t)
	client := newTestClient(t, "parsume_test", srv.URL)
	result, err := client.Parse(context.Background(), FileFromPath(path))
	if err != nil {
		t.Fatalf("Parse(path) error: %v", err)
	}
	if result.PersonalInfo == nil {
		t.Error("expected non-nil personal_info")
	}
}

func TestFileInputReader(t *testing.T) {
	fixture := parseFixture()
	srv := newMockServer(t, map[string]any{parseEndpoint: fixture})
	defer srv.Close()

	client := newTestClient(t, "parsume_test", srv.URL)
	result, err := client.Parse(context.Background(), FileFromReader(strings.NewReader("fake pdf content"), "resume.pdf"))
	if err != nil {
		t.Fatalf("Parse(reader) error: %v", err)
	}
	if result.PersonalInfo == nil {
		t.Error("expected non-nil personal_info")
	}
}

func TestFileInputBytes(t *testing.T) {
	fixture := parseFixture()
	srv := newMockServer(t, map[string]any{parseEndpoint: fixture})
	defer srv.Close()

	client := newTestClient(t, "parsume_test", srv.URL)
	result, err := client.Parse(context.Background(), FileFromBytes([]byte("fake pdf content"), "resume.pdf"))
	if err != nil {
		t.Fatalf("Parse(bytes) error: %v", err)
	}
	if result.PersonalInfo == nil {
		t.Error("expected non-nil personal_info")
	}
}

func TestFileInputNoExtension(t *testing.T) {
	srv := newMockServer(t, map[string]any{parseEndpoint: parseFixture()})
	defer srv.Close()

	client := newTestClient(t, "parsume_test", srv.URL)
	_, err := client.Parse(context.Background(), FileFromBytes([]byte("fake"), "resume"))
	if err == nil {
		t.Fatal("expected error for missing file extension")
	}
	if !strings.Contains(err.Error(), "unsupported file extension") {
		t.Errorf("expected 'unsupported file extension' error, got: %v", err)
	}
}

func TestFileInputUnsupportedExtension(t *testing.T) {
	srv := newMockServer(t, map[string]any{parseEndpoint: parseFixture()})
	defer srv.Close()

	client := newTestClient(t, "parsume_test", srv.URL)
	_, err := client.Parse(context.Background(), FileFromBytes([]byte("fake"), "resume.txt"))
	if err == nil {
		t.Fatal("expected error for unsupported file extension")
	}
	if !strings.Contains(err.Error(), "unsupported file extension") {
		t.Errorf("expected 'unsupported file extension' error, got: %v", err)
	}
}

// --- Error handling tests ---

func TestError401(t *testing.T) {
	srv := newMockServer(t, map[string]any{
		parseEndpoint: &ParsumeError{StatusCode: 401, Message: "Invalid or expired token", ErrorType: "Unauthorized"},
	})
	defer srv.Close()

	client := newTestClient(t, "parsume_invalid", srv.URL)
	_, err := client.Parse(context.Background(), FileFromBytes([]byte("fake"), "resume.pdf"))

	var apiErr *ParsumeError
	if !errors.As(err, &apiErr) {
		t.Fatalf("expected ParsumeError, got %T: %v", err, err)
	}
	if apiErr.StatusCode != 401 {
		t.Errorf("expected status 401, got %d", apiErr.StatusCode)
	}
	if apiErr.Message != "Invalid or expired token" {
		t.Errorf("expected message 'Invalid or expired token', got %q", apiErr.Message)
	}
}

func TestError403(t *testing.T) {
	srv := newMockServer(t, map[string]any{
		parseEndpoint: &ParsumeError{StatusCode: 403, Message: "Plan quota exceeded", ErrorType: "Forbidden"},
	})
	defer srv.Close()

	client := newTestClient(t, "parsume_test", srv.URL)
	_, err := client.Parse(context.Background(), FileFromBytes([]byte("fake"), "resume.pdf"))

	var apiErr *ParsumeError
	if !errors.As(err, &apiErr) {
		t.Fatalf("expected ParsumeError, got %T: %v", err, err)
	}
	if apiErr.StatusCode != 403 {
		t.Errorf("expected status 403, got %d", apiErr.StatusCode)
	}
}

func TestError400(t *testing.T) {
	srv := newMockServer(t, map[string]any{
		parseEndpoint: &ParsumeError{StatusCode: 400, Message: "Unsupported file type", ErrorType: "Bad Request"},
	})
	defer srv.Close()

	client := newTestClient(t, "parsume_test", srv.URL)
	_, err := client.Parse(context.Background(), FileFromBytes([]byte("fake"), "resume.pdf"))

	var apiErr *ParsumeError
	if !errors.As(err, &apiErr) {
		t.Fatalf("expected ParsumeError, got %T: %v", err, err)
	}
	if apiErr.StatusCode != 400 {
		t.Errorf("expected status 400, got %d", apiErr.StatusCode)
	}
}

func TestError500(t *testing.T) {
	srv := newMockServer(t, map[string]any{
		parseEndpoint: &ParsumeError{StatusCode: 500, Message: "Internal server error", ErrorType: "Internal Server Error"},
	})
	defer srv.Close()

	client := newTestClient(t, "parsume_test", srv.URL)
	_, err := client.Parse(context.Background(), FileFromBytes([]byte("fake"), "resume.pdf"))

	var apiErr *ParsumeError
	if !errors.As(err, &apiErr) {
		t.Fatalf("expected ParsumeError, got %T: %v", err, err)
	}
	if apiErr.StatusCode != 500 {
		t.Errorf("expected status 500, got %d", apiErr.StatusCode)
	}
}

// --- Configuration tests ---

func TestCustomBaseURL(t *testing.T) {
	called := false
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		called = true
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(parseFixture())
	}))
	defer srv.Close()

	client := newTestClient(t, "parsume_test", srv.URL)
	_, err := client.Parse(context.Background(), FileFromBytes([]byte("fake"), "resume.pdf"))
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if !called {
		t.Error("expected request to custom base URL")
	}
}

func TestContextCancellation(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Block forever — context should cancel before we respond
		<-r.Context().Done()
	}))
	defer srv.Close()

	ctx, cancel := context.WithCancel(context.Background())
	cancel() // Cancel immediately

	client := newTestClient(t, "parsume_test", srv.URL)
	_, err := client.Parse(ctx, FileFromBytes([]byte("fake"), "resume.pdf"))
	if err == nil {
		t.Fatal("expected error from cancelled context")
	}
}

func TestEmptyAPIKey(t *testing.T) {
	_, err := NewClient("")
	if err == nil {
		t.Fatal("expected error for empty API key")
	}
	if !strings.Contains(err.Error(), "apiKey is required") {
		t.Errorf("expected 'apiKey is required' error, got: %v", err)
	}
}

func TestInsecureBaseURL(t *testing.T) {
	_, err := NewClient("parsume_test", WithBaseURL("http://evil.com"))
	if err == nil {
		t.Fatal("expected error for insecure base URL")
	}
	if !strings.Contains(err.Error(), "HTTPS") {
		t.Errorf("expected HTTPS error, got: %v", err)
	}
}

func TestLocalhostHTTPAllowed(t *testing.T) {
	client, err := NewClient("parsume_test", WithBaseURL("http://localhost:3000"))
	if err != nil {
		t.Fatalf("expected localhost HTTP to be allowed, got: %v", err)
	}
	if client.baseURL != "http://localhost:3000" {
		t.Errorf("expected baseURL 'http://localhost:3000', got %q", client.baseURL)
	}
}

func TestLoopbackHTTPAllowed(t *testing.T) {
	client, err := NewClient("parsume_test", WithBaseURL("http://127.0.0.1:3000"))
	if err != nil {
		t.Fatalf("expected 127.0.0.1 HTTP to be allowed, got: %v", err)
	}
	if client.baseURL != "http://127.0.0.1:3000" {
		t.Errorf("expected baseURL 'http://127.0.0.1:3000', got %q", client.baseURL)
	}
}

// --- Multipart form verification ---

func TestMatchIncludesJobDescription(t *testing.T) {
	expectedJD := "Senior Go developer with 5+ years experience"
	receivedJD := ""

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if err := r.ParseMultipartForm(10 << 20); err != nil {
			writeError(w, 400, "bad form", "BadRequest")
			return
		}
		receivedJD = r.FormValue(jobDescriptionFieldName)

		// Verify resume file is present
		_, _, err := r.FormFile(resumeFieldName)
		if err != nil {
			writeError(w, 400, "missing resume", "BadRequest")
			return
		}

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(matchFixture())
	}))
	defer srv.Close()

	client := newTestClient(t, "parsume_test", srv.URL)
	_, err := client.Match(context.Background(), FileFromBytes([]byte("fake pdf"), "resume.pdf"), expectedJD)
	if err != nil {
		t.Fatalf("Match() error: %v", err)
	}
	if receivedJD != expectedJD {
		t.Errorf("expected job_description %q, got %q", expectedJD, receivedJD)
	}
}

func TestParseFilePathSendsCorrectFilename(t *testing.T) {
	receivedFilename := ""

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if err := r.ParseMultipartForm(10 << 20); err != nil {
			writeError(w, 400, "bad form", "BadRequest")
			return
		}
		_, header, err := r.FormFile(resumeFieldName)
		if err != nil {
			writeError(w, 400, "missing resume", "BadRequest")
			return
		}
		receivedFilename = header.Filename

		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(parseFixture())
	}))
	defer srv.Close()

	path := createTestFile(t)
	client := newTestClient(t, "parsume_test", srv.URL)
	_, err := client.Parse(context.Background(), FileFromPath(path))
	if err != nil {
		t.Fatalf("Parse() error: %v", err)
	}
	if receivedFilename != "test-resume.pdf" {
		t.Errorf("expected filename 'test-resume.pdf', got %q", receivedFilename)
	}
}

func TestAuthHeaderSent(t *testing.T) {
	receivedAuth := ""

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		receivedAuth = r.Header.Get(authHeader)
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(parseFixture())
	}))
	defer srv.Close()

	client := newTestClient(t, "parsume_mykey123", srv.URL)
	_, err := client.Parse(context.Background(), FileFromBytes([]byte("fake"), "resume.pdf"))
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if receivedAuth != "Bearer parsume_mykey123" {
		t.Errorf("expected auth 'Bearer parsume_mykey123', got %q", receivedAuth)
	}
}

func TestUserAgentSent(t *testing.T) {
	receivedUA := ""

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		receivedUA = r.Header.Get("User-Agent")
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(parseFixture())
	}))
	defer srv.Close()

	client := newTestClient(t, "parsume_test", srv.URL)
	_, err := client.Parse(context.Background(), FileFromBytes([]byte("fake"), "resume.pdf"))
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if receivedUA != userAgent {
		t.Errorf("expected User-Agent %q, got %q", userAgent, receivedUA)
	}
}

func TestFilePathNotFound(t *testing.T) {
	srv := newMockServer(t, map[string]any{})
	defer srv.Close()

	client := newTestClient(t, "parsume_test", srv.URL)
	_, err := client.Parse(context.Background(), FileFromPath("/nonexistent/file.pdf"))
	if err == nil {
		t.Fatal("expected error for nonexistent file")
	}
	if !strings.Contains(err.Error(), "failed to open file") {
		t.Errorf("expected 'failed to open file' error, got: %v", err)
	}
}

func TestWithHTTPClient(t *testing.T) {
	customTransport := &http.Transport{}
	customClient := &http.Client{Transport: customTransport}

	client, err := NewClient("parsume_test", WithHTTPClient(customClient))
	if err != nil {
		t.Fatalf("NewClient() error: %v", err)
	}
	if client.httpClient != customClient {
		t.Error("expected custom HTTP client to be set")
	}
}

func TestBaseURLTrailingSlashStripped(t *testing.T) {
	fixture := parseFixture()
	srv := newMockServer(t, map[string]any{parseEndpoint: fixture})
	defer srv.Close()

	client := newTestClient(t, "parsume_test", srv.URL+"///")
	result, err := client.Parse(context.Background(), FileFromBytes([]byte("fake"), "resume.pdf"))
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if result.PersonalInfo == nil {
		t.Error("expected non-nil personal_info")
	}
}

func TestClientStringRedactsKey(t *testing.T) {
	client, err := NewClient("parsume_secret_key_123")
	if err != nil {
		t.Fatalf("NewClient() error: %v", err)
	}
	s := client.String()
	if strings.Contains(s, "parsume_secret_key_123") {
		t.Error("expected API key to be redacted in String() output")
	}
	if !strings.Contains(s, DefaultBaseURL) {
		t.Errorf("expected baseURL in String() output, got %q", s)
	}
}

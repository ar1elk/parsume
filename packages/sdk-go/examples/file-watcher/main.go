// file-watcher watches a directory for new resume files (PDF/DOCX) and
// automatically parses and scores them using the Parsume API.
//
// Usage:
//
//	go run main.go -api-key parsume_xxx -dir ./resumes
//	go run main.go -api-key parsume_xxx -dir ./resumes -base-url http://localhost:3000
//
// The API key can also be set via the PARSUME_API_KEY environment variable.
package main

import (
	"context"
	"flag"
	"fmt"
	"io/fs"
	"log"
	"os"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"

	parsume "github.com/ar1elk/parsume/packages/sdk-go"
	"github.com/fsnotify/fsnotify"
)

const apiKeyEnvVar = "PARSUME_API_KEY"

var supportedExtensions = map[string]bool{
	".pdf": true, ".docx": true,
}

func main() {
	apiKey := flag.String("api-key", "", "Parsume API key (or set PARSUME_API_KEY)")
	baseURL := flag.String("base-url", parsume.DefaultBaseURL, "API base URL")
	dir := flag.String("dir", "", "Directory to watch for resumes (required)")
	flag.Parse()

	if *apiKey == "" {
		*apiKey = os.Getenv(apiKeyEnvVar)
	}
	if *apiKey == "" || *dir == "" {
		flag.Usage()
		os.Exit(1)
	}

	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	sigChan := make(chan os.Signal, 1)
	signal.Notify(sigChan, syscall.SIGINT, syscall.SIGTERM)

	client, err := parsume.NewClient(*apiKey, parsume.WithBaseURL(*baseURL))
	if err != nil {
		log.Fatalf("Failed to create client: %v", err)
	}

	// Process existing files
	processExisting(ctx, client, *dir)

	// Watch for new files
	watcher, err := fsnotify.NewWatcher()
	if err != nil {
		log.Fatalf("Failed to create watcher: %v", err)
	}
	defer watcher.Close()

	if err := watcher.Add(*dir); err != nil {
		log.Fatalf("Failed to watch %s: %v", *dir, err)
	}

	log.Printf("Watching %s for new resumes...\n", *dir)

	for {
		select {
		case event, ok := <-watcher.Events:
			if !ok {
				return
			}
			if event.Has(fsnotify.Create) && isSupportedFile(event.Name) {
				info, err := os.Lstat(event.Name)
				if err != nil || info.Mode()&os.ModeSymlink != 0 {
					continue
				}
				analyzeResume(ctx, client, event.Name)
			}
		case err, ok := <-watcher.Errors:
			if !ok {
				return
			}
			log.Printf("Watcher error: %v", err)
		case <-sigChan:
			log.Println("Shutting down.")
			return
		}
	}
}

func processExisting(ctx context.Context, client *parsume.Client, dir string) {
	entries, err := os.ReadDir(dir)
	if err != nil {
		return
	}
	for _, entry := range entries {
		if entry.IsDir() || entry.Type()&fs.ModeSymlink != 0 {
			continue
		}
		path := filepath.Join(dir, entry.Name())
		if isSupportedFile(path) {
			analyzeResume(ctx, client, path)
		}
	}
}

func analyzeResume(ctx context.Context, client *parsume.Client, path string) {
	name := filepath.Base(path)
	log.Printf("\n--- %s ---", name)

	// Parse: extract structured data
	parsed, err := client.Parse(ctx, parsume.FileFromPath(path))
	if err != nil {
		log.Printf("  Parse failed: %v", err)
		return
	}

	fullName := "Unknown"
	if parsed.PersonalInfo != nil && parsed.PersonalInfo.FullName != nil {
		fullName = *parsed.PersonalInfo.FullName
	}
	years := 0.0
	if parsed.TotalYearsExperience != nil {
		years = *parsed.TotalYearsExperience
	}
	seniority := "unknown"
	if parsed.SeniorityLevel != nil {
		seniority = string(*parsed.SeniorityLevel)
	}

	log.Printf("  Name:       %s", fullName)
	log.Printf("  Experience: %.0f years (%s)", years, seniority)
	if parsed.Skills != nil {
		log.Printf("  Skills:     %s", strings.Join(parsed.Skills.Technical, ", "))
	}

	// Score: ATS quality check
	scored, err := client.Score(ctx, parsume.FileFromPath(path))
	if err != nil {
		log.Printf("  Score failed: %v", err)
		return
	}

	log.Printf("  ATS Score:  %d/100 (grade %s)", scored.OverallScore, scored.Grade)
	if scored.EstimatedATSPassRate > 0 {
		log.Printf("  Pass Rate:  %d%%", scored.EstimatedATSPassRate)
	}

	fmt.Println()
}

func isSupportedFile(path string) bool {
	ext := strings.ToLower(filepath.Ext(path))
	return supportedExtensions[ext]
}

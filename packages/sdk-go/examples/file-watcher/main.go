// file-watcher watches a directory for new resume files (PDF/DOCX), scores them
// concurrently via the Cheetah-Res API, and copies the top N highest-scoring
// resumes to a destination directory.
//
// Usage:
//
//	go run main.go -api-key cr_live_xxx -src ./resumes -dst ./top-resumes -top 5 -concurrency 4
//
// The API key can also be set via the CHEETAH_RES_API_KEY environment variable.
package main

import (
	"context"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"log"
	"os"
	"os/signal"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"syscall"

	cheetahres "github.com/ar1elk/cheetah-res/packages/sdk-go"
	"github.com/fsnotify/fsnotify"
)

const (
	defaultConcurrency = 4
	defaultTopN        = 5
	dstDirPermissions  = 0700
	apiKeyEnvVar       = "CHEETAH_RES_API_KEY"
)

var supportedExtensions = map[string]bool{
	".pdf":  true,
	".docx": true,
	".doc":  true,
}

type scoredResume struct {
	path  string
	score int
	grade cheetahres.Grade
	name  string
}

func main() {
	apiKey := flag.String("api-key", "", "Cheetah-Res API key (or set CHEETAH_RES_API_KEY env var)")
	baseURL := flag.String("base-url", cheetahres.DefaultBaseURL, "API base URL")
	srcDir := flag.String("src", "", "Source directory to watch for resumes (required)")
	dstDir := flag.String("dst", "", "Destination directory for top resumes (required)")
	topN := flag.Int("top", defaultTopN, "Number of top resumes to keep")
	concurrency := flag.Int("concurrency", defaultConcurrency, "Number of concurrent workers")
	flag.Parse()

	// Fall back to environment variable for API key
	if *apiKey == "" {
		*apiKey = os.Getenv(apiKeyEnvVar)
	}

	if *apiKey == "" || *srcDir == "" || *dstDir == "" {
		flag.Usage()
		os.Exit(1)
	}

	if err := os.MkdirAll(*dstDir, dstDirPermissions); err != nil {
		log.Fatalf("Failed to create destination directory: %v", err)
	}

	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	// Graceful shutdown on SIGINT/SIGTERM
	sigChan := make(chan os.Signal, 1)
	signal.Notify(sigChan, syscall.SIGINT, syscall.SIGTERM)

	client := cheetahres.NewClient(*apiKey, cheetahres.WithBaseURL(*baseURL))

	fileChan := make(chan string, *concurrency*2)
	resultChan := make(chan scoredResume, *concurrency*2)

	// Start workers
	var wg sync.WaitGroup
	for i := 0; i < *concurrency; i++ {
		wg.Add(1)
		go worker(ctx, client, fileChan, resultChan, &wg, i+1)
	}

	// Close resultChan when all workers are done
	go func() {
		wg.Wait()
		close(resultChan)
	}()

	// Start collector
	var collectorWg sync.WaitGroup
	collectorWg.Add(1)
	var results []scoredResume
	go func() {
		defer collectorWg.Done()
		for sr := range resultChan {
			results = append(results, sr)
			log.Printf("[collector] Scored %s: %d/100 (grade %s)", sr.name, sr.score, sr.grade)
		}
	}()

	// Process any existing files in the source directory first
	processExistingFiles(*srcDir, fileChan)

	// Start file watcher
	watcher, err := fsnotify.NewWatcher()
	if err != nil {
		log.Fatalf("Failed to create watcher: %v", err)
	}
	defer watcher.Close()

	if err := watcher.Add(*srcDir); err != nil {
		log.Fatalf("Failed to watch directory %s: %v", *srcDir, err)
	}

	log.Printf("Watching %s for new resumes (top %d, %d workers)...", *srcDir, *topN, *concurrency)
	log.Printf("Press Ctrl+C to stop and copy top resumes to %s", *dstDir)

	// Watch loop — uses select to safely stop sending on fileChan when ctx is cancelled
	go func() {
		for {
			select {
			case event, ok := <-watcher.Events:
				if !ok {
					return
				}
				if event.Has(fsnotify.Create) && isSupportedFile(event.Name) {
					if !isRegularFile(event.Name) {
						log.Printf("[watcher] Skipping non-regular file: %s", filepath.Base(event.Name))
						continue
					}
					log.Printf("[watcher] New file detected: %s", filepath.Base(event.Name))
					select {
					case fileChan <- event.Name:
					case <-ctx.Done():
						return
					}
				}
			case err, ok := <-watcher.Errors:
				if !ok {
					return
				}
				log.Printf("[watcher] Error: %v", err)
			case <-ctx.Done():
				return
			}
		}
	}()

	// Wait for shutdown signal
	<-sigChan
	log.Println("\nShutting down...")
	cancel()

	// Close fileChan to signal workers to stop, then wait for completion
	close(fileChan)
	wg.Wait()
	collectorWg.Wait()

	// Copy top N results
	if len(results) == 0 {
		log.Println("No resumes were processed.")
		return
	}

	copyTopResumes(results, *dstDir, *topN)
}

func worker(ctx context.Context, client *cheetahres.Client, files <-chan string, results chan<- scoredResume, wg *sync.WaitGroup, id int) {
	defer wg.Done()
	for path := range files {
		select {
		case <-ctx.Done():
			return
		default:
		}

		name := filepath.Base(path)
		log.Printf("[worker %d] Scoring %s...", id, name)

		scoreResp, err := client.Score(ctx, path)
		if err != nil {
			log.Printf("[worker %d] Error scoring %s: %v", id, name, err)
			continue
		}

		results <- scoredResume{
			path:  path,
			score: scoreResp.OverallScore,
			grade: scoreResp.Grade,
			name:  name,
		}
	}
}

func processExistingFiles(dir string, fileChan chan<- string) {
	entries, err := os.ReadDir(dir)
	if err != nil {
		log.Printf("Warning: could not read source directory: %v", err)
		return
	}

	count := 0
	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}
		// Skip symlinks
		if entry.Type()&fs.ModeSymlink != 0 {
			log.Printf("[watcher] Skipping symlink: %s", entry.Name())
			continue
		}
		path := filepath.Join(dir, entry.Name())
		if isSupportedFile(path) {
			fileChan <- path
			count++
		}
	}

	if count > 0 {
		log.Printf("[watcher] Found %d existing resume(s) to process", count)
	}
}

func copyTopResumes(results []scoredResume, dstDir string, topN int) {
	// Sort by score descending
	sort.Slice(results, func(i, j int) bool {
		return results[i].score > results[j].score
	})

	if topN > len(results) {
		topN = len(results)
	}

	log.Printf("\n=== Top %d Resume(s) ===", topN)

	for i, sr := range results[:topN] {
		dstPath := filepath.Join(dstDir, sr.name)
		if err := copyFile(sr.path, dstPath); err != nil {
			log.Printf("  %d. %s — %d/100 (grade %s) — COPY FAILED: %v", i+1, sr.name, sr.score, sr.grade, err)
			continue
		}
		log.Printf("  %d. %s — %d/100 (grade %s) → %s", i+1, sr.name, sr.score, sr.grade, dstPath)
	}

	if len(results) > topN {
		fmt.Println()
		log.Printf("Skipped %d lower-scoring resume(s):", len(results)-topN)
		for _, sr := range results[topN:] {
			log.Printf("  - %s — %d/100 (grade %s)", sr.name, sr.score, sr.grade)
		}
	}
}

func copyFile(src, dst string) error {
	// Verify source is a regular file (not a symlink)
	if !isRegularFile(src) {
		return fmt.Errorf("source is not a regular file: %s", src)
	}

	srcFile, err := os.Open(src)
	if err != nil {
		return err
	}
	defer srcFile.Close()

	dstFile, err := os.Create(dst)
	if err != nil {
		return err
	}
	defer dstFile.Close()

	_, err = io.Copy(dstFile, srcFile)
	return err
}

func isSupportedFile(path string) bool {
	ext := strings.ToLower(filepath.Ext(path))
	return supportedExtensions[ext]
}

func isRegularFile(path string) bool {
	info, err := os.Lstat(path)
	if err != nil {
		return false
	}
	return info.Mode().IsRegular()
}

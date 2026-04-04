// file-watcher watches a directory for new resume files (PDF/DOCX), analyzes
// them using multiple Parsume endpoints (score, match, parse), and automatically
// copies the top N candidates to a destination directory on a configurable interval.
//
// Each resume gets a composite score based on:
//   - ATS quality score (40% weight)
//   - Job match score (40% weight)  — requires -job flag
//   - Experience years (20% weight) — extracted from parse
//
// Usage:
//
//	go run main.go \
//	  -api-key parsume_xxx \
//	  -src ./resumes \
//	  -dst ./top-resumes \
//	  -job "Senior Go developer with 5+ years experience in distributed systems" \
//	  -top 3 \
//	  -interval 30s
//
// The API key can also be set via the PARSUME_API_KEY environment variable.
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
	"time"

	parsume "github.com/ar1elk/parsume/packages/sdk-go"
	"github.com/fsnotify/fsnotify"
)

const (
	defaultConcurrency = 4
	defaultTopN        = 3
	defaultInterval    = 30 * time.Second
	dstDirPermissions  = 0700
	apiKeyEnvVar       = "PARSUME_API_KEY"

	weightScore   = 0.40
	weightMatch   = 0.40
	weightYears   = 0.20
	maxYearsScale = 15.0 // years of experience are normalized to 0-100 with this cap
)

var supportedExtensions = map[string]bool{
	".pdf":  true,
	".docx": true,
	".doc":  true,
}

type analyzedResume struct {
	path           string
	name           string
	atsScore       int
	atsGrade       parsume.Grade
	matchScore     int
	matchVerdict   string
	yearsExp       float64
	compositeScore float64
}

func (r *analyzedResume) computeComposite(hasJobDesc bool) {
	if hasJobDesc {
		yearsPct := (r.yearsExp / maxYearsScale) * 100
		if yearsPct > 100 {
			yearsPct = 100
		}
		r.compositeScore = float64(r.atsScore)*weightScore +
			float64(r.matchScore)*weightMatch +
			yearsPct*weightYears
	} else {
		// Without job description, score + years only
		yearsPct := (r.yearsExp / maxYearsScale) * 100
		if yearsPct > 100 {
			yearsPct = 100
		}
		r.compositeScore = float64(r.atsScore)*0.70 + yearsPct*0.30
	}
}

func main() {
	apiKey := flag.String("api-key", "", "Parsume API key (or set PARSUME_API_KEY env var)")
	baseURL := flag.String("base-url", parsume.DefaultBaseURL, "API base URL")
	srcDir := flag.String("src", "", "Source directory to watch for resumes (required)")
	dstDir := flag.String("dst", "", "Destination directory for top resumes (required)")
	jobDesc := flag.String("job", "", "Job description to match against (enables match scoring)")
	topN := flag.Int("top", defaultTopN, "Number of top resumes to keep")
	concurrency := flag.Int("concurrency", defaultConcurrency, "Number of concurrent workers")
	interval := flag.Duration("interval", defaultInterval, "How often to update the top folder")
	flag.Parse()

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

	sigChan := make(chan os.Signal, 1)
	signal.Notify(sigChan, syscall.SIGINT, syscall.SIGTERM)

	client := parsume.NewClient(*apiKey, parsume.WithBaseURL(*baseURL))
	hasJobDesc := *jobDesc != ""

	fileChan := make(chan string, *concurrency*2)
	resultChan := make(chan analyzedResume, *concurrency*2)

	// Start workers
	var wg sync.WaitGroup
	for i := 0; i < *concurrency; i++ {
		wg.Add(1)
		go worker(ctx, client, *jobDesc, fileChan, resultChan, &wg, i+1)
	}

	go func() {
		wg.Wait()
		close(resultChan)
	}()

	// Collector — accumulates results and updates top folder on interval
	var mu sync.Mutex
	var results []analyzedResume

	go func() {
		for r := range resultChan {
			r.computeComposite(hasJobDesc)
			mu.Lock()
			results = append(results, r)
			mu.Unlock()

			if hasJobDesc {
				log.Printf("[result] %s — ATS: %d (%s) | Match: %d (%s) | Exp: %.0fy | Composite: %.0f",
					r.name, r.atsScore, r.atsGrade, r.matchScore, r.matchVerdict, r.yearsExp, r.compositeScore)
			} else {
				log.Printf("[result] %s — ATS: %d (%s) | Exp: %.0fy | Composite: %.0f",
					r.name, r.atsScore, r.atsGrade, r.yearsExp, r.compositeScore)
			}
		}
	}()

	// Process existing files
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

	if hasJobDesc {
		log.Printf("Watching %s (top %d, %d workers, updating every %s)", *srcDir, *topN, *concurrency, *interval)
		log.Printf("Job: %s", *jobDesc)
	} else {
		log.Printf("Watching %s (top %d, %d workers, updating every %s, no job description — match disabled)", *srcDir, *topN, *concurrency, *interval)
	}

	// Watch for new files
	go func() {
		for {
			select {
			case event, ok := <-watcher.Events:
				if !ok {
					return
				}
				if event.Has(fsnotify.Create) && isSupportedFile(event.Name) {
					if !isRegularFile(event.Name) {
						continue
					}
					log.Printf("[watcher] New file: %s", filepath.Base(event.Name))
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

	// Periodic update of top folder
	ticker := time.NewTicker(*interval)
	defer ticker.Stop()

	for {
		select {
		case <-ticker.C:
			mu.Lock()
			snapshot := make([]analyzedResume, len(results))
			copy(snapshot, results)
			mu.Unlock()

			if len(snapshot) > 0 {
				updateTopFolder(snapshot, *dstDir, *topN, hasJobDesc)
			}
		case <-sigChan:
			log.Println("\nShutting down...")
			cancel()
			close(fileChan)
			wg.Wait()

			// Final update
			mu.Lock()
			snapshot := make([]analyzedResume, len(results))
			copy(snapshot, results)
			mu.Unlock()

			if len(snapshot) > 0 {
				updateTopFolder(snapshot, *dstDir, *topN, hasJobDesc)
			}
			return
		}
	}
}

func worker(ctx context.Context, client *parsume.Client, jobDesc string, files <-chan string, results chan<- analyzedResume, wg *sync.WaitGroup, id int) {
	defer wg.Done()
	for path := range files {
		select {
		case <-ctx.Done():
			return
		default:
		}

		name := filepath.Base(path)
		log.Printf("[worker %d] Analyzing %s...", id, name)

		r := analyzedResume{path: path, name: name}

		// 1. Score (ATS quality)
		scoreResp, err := client.Score(ctx, path)
		if err != nil {
			log.Printf("[worker %d] Score failed for %s: %v", id, name, err)
			continue
		}
		r.atsScore = scoreResp.OverallScore
		r.atsGrade = scoreResp.Grade

		// 2. Parse (extract experience years)
		parseResp, err := client.Parse(ctx, path)
		if err != nil {
			log.Printf("[worker %d] Parse failed for %s: %v", id, name, err)
			continue
		}
		if parseResp.TotalYearsExperience != nil {
			r.yearsExp = *parseResp.TotalYearsExperience
		}

		// 3. Match (if job description provided)
		if jobDesc != "" {
			matchResp, err := client.Match(ctx, path, jobDesc)
			if err != nil {
				log.Printf("[worker %d] Match failed for %s: %v", id, name, err)
				continue
			}
			r.matchScore = matchResp.OverallScore
			r.matchVerdict = string(matchResp.Verdict)
		}

		results <- r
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
		if entry.Type()&fs.ModeSymlink != 0 {
			continue
		}
		path := filepath.Join(dir, entry.Name())
		if isSupportedFile(path) {
			fileChan <- path
			count++
		}
	}

	if count > 0 {
		log.Printf("[watcher] Found %d existing resume(s)", count)
	}
}

func updateTopFolder(results []analyzedResume, dstDir string, topN int, hasJobDesc bool) {
	sort.Slice(results, func(i, j int) bool {
		return results[i].compositeScore > results[j].compositeScore
	})

	if topN > len(results) {
		topN = len(results)
	}

	// Clear old files from dst
	entries, _ := os.ReadDir(dstDir)
	for _, e := range entries {
		os.Remove(filepath.Join(dstDir, e.Name()))
	}

	log.Printf("\n=== Top %d Resume(s) ===", topN)

	for i, r := range results[:topN] {
		dstPath := filepath.Join(dstDir, r.name)
		if err := copyFile(r.path, dstPath); err != nil {
			log.Printf("  %d. %s — COPY FAILED: %v", i+1, r.name, err)
			continue
		}
		if hasJobDesc {
			log.Printf("  %d. %s — composite %.0f (ATS: %d, Match: %d, Exp: %.0fy)",
				i+1, r.name, r.compositeScore, r.atsScore, r.matchScore, r.yearsExp)
		} else {
			log.Printf("  %d. %s — composite %.0f (ATS: %d, Exp: %.0fy)",
				i+1, r.name, r.compositeScore, r.atsScore, r.yearsExp)
		}
	}

	if len(results) > topN {
		fmt.Println()
		log.Printf("Skipped %d resume(s):", len(results)-topN)
		for _, r := range results[topN:] {
			log.Printf("  - %s — composite %.0f", r.name, r.compositeScore)
		}
	}
}

func copyFile(src, dst string) error {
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

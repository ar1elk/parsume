export const SDK_NAME = 'Go';
export const PACKAGE_NAME = 'github.com/ar1elk/parsume/packages/sdk-go';
export const INSTALL_COMMAND =
  'go get github.com/ar1elk/parsume/packages/sdk-go';

export const SETUP_EXAMPLE = `package main

import (
    "log"
    "os"

    parsume "github.com/ar1elk/parsume/packages/sdk-go"
)

func main() {
    client, err := parsume.NewClient(os.Getenv("PARSUME_API_KEY"))
    if err != nil {
        log.Fatal(err)
    }
}`;

export const PARSE_EXAMPLE = `package main

import (
    "context"
    "fmt"
    "log"
    "os"

    parsume "github.com/ar1elk/parsume/packages/sdk-go"
)

func main() {
    client, err := parsume.NewClient(os.Getenv("PARSUME_API_KEY"))
    if err != nil {
        log.Fatal(err)
    }

    parsed, err := client.Parse(
        context.Background(),
        parsume.FileFromPath("resume.pdf"),
    )
    if err != nil {
        log.Fatal(err)
    }

    fmt.Println(parsed.PersonalInfo.FullName)
    fmt.Println(parsed.Skills.Technical)
}`;

export const MATCH_EXAMPLE = `jobDescription := \`
Senior Full Stack Developer
Requirements: React, Node.js, PostgreSQL, 5+ years experience
\`

result, err := client.Match(
    context.Background(),
    parsume.FileFromPath("resume.pdf"),
    jobDescription,
)
if err != nil {
    log.Fatal(err)
}

fmt.Println(result.MatchScore)
fmt.Println(result.MatchingSkills)
fmt.Println(result.MissingSkills)`;

export const GAPS_EXAMPLE = `jobDescription := \`
Senior Full Stack Developer
Requirements: React, Node.js, PostgreSQL, 5+ years experience
\`

gaps, err := client.Gaps(
    context.Background(),
    parsume.FileFromPath("resume.pdf"),
    jobDescription,
)
if err != nil {
    log.Fatal(err)
}

fmt.Println(gaps.Readiness)
for _, gap := range gaps.Gaps {
    fmt.Printf("%s - %s\\n", gap.Skill, gap.Recommendation)
}`;

export const SCORE_EXAMPLE = `score, err := client.Score(
    context.Background(),
    parsume.FileFromPath("resume.pdf"),
)
if err != nil {
    log.Fatal(err)
}

fmt.Println(score.OverallScore)
for _, section := range score.Sections {
    fmt.Printf("%s: %d\\n", section.Name, section.Score)
}`;

export const ERROR_HANDLING_EXAMPLE = `import "errors"

parsed, err := client.Parse(
    context.Background(),
    parsume.FileFromPath("resume.pdf"),
)
if err != nil {
    var apiErr *parsume.ParsumeError
    if errors.As(err, &apiErr) {
        fmt.Println(apiErr.StatusCode)  // HTTP status code
        fmt.Println(apiErr.Message)     // Error message
        fmt.Println(apiErr.ErrorType)   // Error type
    } else {
        // Network or other error
        log.Fatal(err)
    }
}`;

export const FILE_INPUT_EXAMPLE = `// From file path
fileFromPath := parsume.FileFromPath("resume.pdf")

// From io.Reader
f, _ := os.Open("resume.pdf")
defer f.Close()
fileFromReader := parsume.FileFromReader(f, "resume.pdf")

// From byte slice
data, _ := os.ReadFile("resume.pdf")
fileFromBytes := parsume.FileFromBytes(data, "resume.pdf")`;

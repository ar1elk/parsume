# @parsume/sdk

Official Node.js SDK for the [Parsume](https://parsume.com) resume analysis API.

## Install

```bash
npm install @parsume/sdk
```

## Quick Start

```typescript
import { Parsume } from "@parsume/sdk";
import { readFileSync } from "fs";

const client = new Parsume({ apiKey: "YOUR_API_KEY" });

// Parse a resume
const parsed = await client.parse({
  file: readFileSync("resume.pdf"),
  filename: "resume.pdf",
});
console.log(parsed.personal_info?.full_name);

// Match resume against a job description
const match = await client.match({
  file: readFileSync("resume.pdf"),
  filename: "resume.pdf",
  jobDescription: "We are looking for a Senior React Developer...",
});
console.log(match.overall_score, match.verdict);

// Analyze skill gaps
const gaps = await client.gaps({
  file: readFileSync("resume.pdf"),
  filename: "resume.pdf",
  jobDescription: "We are looking for a Senior React Developer...",
});
console.log(gaps.critical_gaps);

// Score resume quality
const score = await client.score({
  file: readFileSync("resume.pdf"),
  filename: "resume.pdf",
});
console.log(score.overall_score, score.grade);
```

## Error Handling

```typescript
import { Parsume, ParsumeError } from "@parsume/sdk";

try {
  const parsed = await client.parse({ file, filename: "resume.pdf" });
} catch (err) {
  if (err instanceof ParsumeError) {
    console.error(err.statusCode, err.message);
  }
}
```

## API Reference

### `new Parsume(options)`

| Option    | Type     | Required | Default                         |
| --------- | -------- | -------- | ------------------------------- |
| `apiKey`  | `string` | Yes      | —                               |
| `baseUrl` | `string` | No       | `https://api.parsume.com`   |

### Methods

| Method                        | Description                              |
| ----------------------------- | ---------------------------------------- |
| `parse(input: ResumeInput)`   | Extract structured data from a resume    |
| `match(input: JobMatchInput)` | Match a resume against a job description |
| `gaps(input: JobMatchInput)`  | Analyze skill gaps for a job             |
| `score(input: ResumeInput)`   | Score resume quality and ATS readiness   |

All methods accept a `file` (Buffer or Blob) and `filename`. `match` and `gaps` also require `jobDescription`.

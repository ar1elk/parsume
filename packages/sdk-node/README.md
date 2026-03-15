# @cheetah-res/sdk

Official Node.js SDK for the [Cheetah-Res](https://cheetah-res.com) resume analysis API.

## Install

```bash
npm install @cheetah-res/sdk
```

## Quick Start

```typescript
import { CheetahRes } from "@cheetah-res/sdk";
import { readFileSync } from "fs";

const client = new CheetahRes({ apiKey: "YOUR_API_KEY" });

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
import { CheetahRes, CheetahResError } from "@cheetah-res/sdk";

try {
  const parsed = await client.parse({ file, filename: "resume.pdf" });
} catch (err) {
  if (err instanceof CheetahResError) {
    console.error(err.statusCode, err.message);
  }
}
```

## API Reference

### `new CheetahRes(options)`

| Option    | Type     | Required | Default                         |
| --------- | -------- | -------- | ------------------------------- |
| `apiKey`  | `string` | Yes      | —                               |
| `baseUrl` | `string` | No       | `https://api.cheetah-res.com`   |

### Methods

| Method                        | Description                              |
| ----------------------------- | ---------------------------------------- |
| `parse(input: ResumeInput)`   | Extract structured data from a resume    |
| `match(input: JobMatchInput)` | Match a resume against a job description |
| `gaps(input: JobMatchInput)`  | Analyze skill gaps for a job             |
| `score(input: ResumeInput)`   | Score resume quality and ATS readiness   |

All methods accept a `file` (Buffer or Blob) and `filename`. `match` and `gaps` also require `jobDescription`.

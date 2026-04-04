# parsume

Official Python SDK for the [Parsume](https://parsume.com) resume analysis API.

## Install

```bash
pip install parsume
```

## Quick Start

```python
from parsume import Parsume

client = Parsume(api_key="YOUR_API_KEY")

# Parse a resume
parsed = client.parse("resume.pdf")
print(parsed.personal_info.full_name)

# Match resume against a job description
match = client.match("resume.pdf", job_description="Senior React Developer...")
print(match.overall_score, match.verdict)

# Analyze skill gaps
gaps = client.gaps("resume.pdf", job_description="Senior React Developer...")
print(gaps.critical_gaps)

# Score resume quality
score = client.score("resume.pdf")
print(score.overall_score, score.grade)
```

## Error Handling

```python
from parsume import Parsume, ParsumeError

try:
    parsed = client.parse("resume.pdf")
except ParsumeError as e:
    print(e.status_code, str(e))
```

## API Reference

### `Parsume(api_key, base_url="https://api.parsume.com")`

### Methods

| Method | Description |
|---|---|
| `parse(file, filename=None)` | Extract structured data from a resume |
| `match(file, job_description, filename=None)` | Match a resume against a job description |
| `gaps(file, job_description, filename=None)` | Analyze skill gaps for a job |
| `score(file, filename=None)` | Score resume quality and ATS readiness |

`file` can be a file path (str/Path) or a file-like object (BinaryIO).

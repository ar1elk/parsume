# cheetah-res

Official Python SDK for the [Cheetah-Res](https://cheetah-res.com) resume analysis API.

## Install

```bash
pip install cheetah-res
```

## Quick Start

```python
from cheetah_res import CheetahRes

client = CheetahRes(api_key="YOUR_API_KEY")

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
from cheetah_res import CheetahRes, CheetahResError

try:
    parsed = client.parse("resume.pdf")
except CheetahResError as e:
    print(e.status_code, str(e))
```

## API Reference

### `CheetahRes(api_key, base_url="https://api.cheetah-res.com")`

### Methods

| Method | Description |
|---|---|
| `parse(file, filename=None)` | Extract structured data from a resume |
| `match(file, job_description, filename=None)` | Match a resume against a job description |
| `gaps(file, job_description, filename=None)` | Analyze skill gaps for a job |
| `score(file, filename=None)` | Score resume quality and ATS readiness |

`file` can be a file path (str/Path) or a file-like object (BinaryIO).

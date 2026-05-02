export const SDK_NAME = 'Python';
export const PACKAGE_NAME = 'parsume';
export const INSTALL_COMMAND = 'pip install parsume';

export const SETUP_EXAMPLE = `import os
from parsume import Parsume

client = Parsume(
    api_key=os.environ["PARSUME_API_KEY"],
    # base_url="https://custom-api-url.com",  # optional, defaults to Parsume API
)`;

export const PARSE_EXAMPLE = `import os
from parsume import Parsume

client = Parsume(api_key=os.environ["PARSUME_API_KEY"])

parsed = client.parse("resume.pdf")

print(parsed.personal_info.full_name)       # "Jane Doe"
print(parsed.skills.technical)               # ["TypeScript", "Python", "Go"]
print(parsed.total_years_experience)         # 8
print(parsed.seniority_level)                # "senior"`;

export const MATCH_EXAMPLE = `job_description = """
Senior Full Stack Developer
Requirements: React, Node.js, PostgreSQL, 5+ years experience
"""

result = client.match("resume.pdf", job_description)

print(result.overall_score)                              # 82
print(result.verdict)                                    # "good_match"
print(result.breakdown.skills.matched_skills)            # ["TypeScript", "React", ...]
print(result.breakdown.skills.missing_required_skills)   # ["Kubernetes"]
print(result.recommendation)`;

export const GAPS_EXAMPLE = `job_description = """
Senior Full Stack Developer
Requirements: React, Node.js, PostgreSQL, 5+ years experience
"""

gaps = client.gaps("resume.pdf", job_description)

print(gaps.overall_readiness)    # "3_6_months"
print(gaps.total_gap_score)      # 25

for gap in gaps.critical_gaps:
    print(gap.skill, "-", gap.how_to_bridge)`;

export const SCORE_EXAMPLE = `score = client.score("resume.pdf")

print(score.overall_score)                      # 78
print(score.grade)                               # "B"
print(score.ats_friendly)                        # True
print(score.section_scores.summary.score)        # 65
print(score.section_scores.summary.issues)       # ["Too generic..."]

for improvement in score.improvements:
    print(improvement.priority, improvement.suggestion)`;

export const ERROR_HANDLING_EXAMPLE = `import os
from parsume import Parsume, ParsumeError

client = Parsume(api_key=os.environ["PARSUME_API_KEY"])

try:
    parsed = client.parse("resume.pdf")
except ParsumeError as e:
    print(e.status_code)   # HTTP status code
    print(e.message)       # Error message
    print(e.error_type)    # Error type`;

export const ASYNC_EXAMPLE = `import asyncio
import os
from parsume import AsyncParsume

async def main():
    client = AsyncParsume(api_key=os.environ["PARSUME_API_KEY"])

    # All methods are async
    parsed = await client.parse("resume.pdf")
    print(parsed.personal_info.full_name)

    # Run multiple analyses concurrently
    score, gaps = await asyncio.gather(
        client.score("resume.pdf"),
        client.gaps("resume.pdf", "Job description here"),
    )
    print(score.overall_score)
    print(gaps.overall_readiness)

asyncio.run(main())`;

export const FILE_INPUT_EXAMPLE = `# From file path (string or Path)
parsed = client.parse("resume.pdf")

# From pathlib.Path
from pathlib import Path
parsed = client.parse(Path("resumes") / "resume.pdf")

# From file-like object
with open("resume.pdf", "rb") as f:
    parsed = client.parse(f)`;

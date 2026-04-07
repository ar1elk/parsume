export const SDK_NAME = 'Python';
export const PACKAGE_NAME = 'parsume';
export const INSTALL_COMMAND = 'pip install parsume';

export const SETUP_EXAMPLE = `import os
from parsume import Parsume

client = Parsume(api_key=os.environ["PARSUME_API_KEY"])`;

export const PARSE_EXAMPLE = `import os
from parsume import Parsume

client = Parsume(api_key=os.environ["PARSUME_API_KEY"])

parsed = client.parse("resume.pdf")

print(parsed.personal_info.full_name)
print(parsed.skills.technical)
print(parsed.experience)`;

export const MATCH_EXAMPLE = `job_description = """
Senior Full Stack Developer
Requirements: React, Node.js, PostgreSQL, 5+ years experience
"""

result = client.match("resume.pdf", job_description)

print(result.match_score)
print(result.matching_skills)
print(result.missing_skills)`;

export const GAPS_EXAMPLE = `job_description = """
Senior Full Stack Developer
Requirements: React, Node.js, PostgreSQL, 5+ years experience
"""

gaps = client.gaps("resume.pdf", job_description)

print(gaps.readiness)
for gap in gaps.gaps:
    print(gap.skill, "-", gap.recommendation)`;

export const SCORE_EXAMPLE = `score = client.score("resume.pdf")

print(score.overall_score)
for section in score.sections:
    print(section.name, section.score)`;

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
    print(gaps.readiness)

asyncio.run(main())`;

export const FILE_INPUT_EXAMPLE = `# From file path (string or Path)
parsed = client.parse("resume.pdf")

# From pathlib.Path
from pathlib import Path
parsed = client.parse(Path("resumes") / "resume.pdf")

# From file-like object
with open("resume.pdf", "rb") as f:
    parsed = client.parse(f)`;

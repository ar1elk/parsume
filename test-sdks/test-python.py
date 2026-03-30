"""
Cheetah-Res Python SDK Test

Prerequisites:
    1. Start the API:  npm run dev:api
    2. Generate an API key from the dashboard
    3. Place a resume PDF in this directory as "resume.pdf"
    4. Install the SDK:  pip install ../packages/sdk-python/dist/cheetah_res-0.1.0-py3-none-any.whl

Run:
    CHEETAH_RES_API_KEY=cr_live_... python test-sdks/test-python.py
"""

import dataclasses
import json
import os
import sys

from cheetah_res import CheetahRes

API_KEY = os.environ.get("CHEETAH_RES_API_KEY", "")
BASE_URL = os.environ.get("CHEETAH_RES_BASE_URL", "http://localhost:3000")
RESUME_PATH = os.environ.get("RESUME_PATH", "test-sdks/resume.pdf")

JOB_DESCRIPTION = """
We are looking for a Senior Software Engineer with 5+ years of experience
in TypeScript, Node.js, and React. The ideal candidate has experience with
cloud infrastructure (AWS or GCP), CI/CD pipelines, and has led a team of
at least 3 developers. Strong communication skills and experience with
agile methodologies are required. Experience with AI/ML is a plus.
"""

SEPARATOR = "=" * 60


def print_section(title: str) -> None:
    print(f"\n{SEPARATOR}")
    print(f"  {title}")
    print(SEPARATOR)


def print_response(response: object) -> None:
    data = dataclasses.asdict(response)
    print(json.dumps(data, indent=2, default=str))


# ── Validation ────────────────────────────────────────

if not API_KEY:
    print("ERROR: Set CHEETAH_RES_API_KEY environment variable")
    print("  export CHEETAH_RES_API_KEY=cr_live_...")
    sys.exit(1)

if not os.path.exists(RESUME_PATH):
    print(f'ERROR: Resume file not found at "{RESUME_PATH}"')
    print("  Place a PDF resume at test-sdks/resume.pdf")
    print("  Or set RESUME_PATH=/path/to/resume.pdf")
    sys.exit(1)

# ── Test ──────────────────────────────────────────────

client = CheetahRes(api_key=API_KEY, base_url=BASE_URL)

print(f"Testing Cheetah-Res Python SDK against {BASE_URL}")
print(f"Resume: {RESUME_PATH}")

try:
    # 1. Parse
    print_section("POST /resume/parse")
    parsed = client.parse(RESUME_PATH)
    print_response(parsed)
    print("  ✓ Parse passed")

    # 2. Score
    print_section("POST /resume/score")
    score = client.score(RESUME_PATH)
    print_response(score)
    print("  ✓ Score passed")

    # 3. Match
    print_section("POST /resume/match")
    match = client.match(RESUME_PATH, JOB_DESCRIPTION)
    print_response(match)
    print("  ✓ Match passed")

    # 4. Gaps
    print_section("POST /resume/gaps")
    gaps = client.gaps(RESUME_PATH, JOB_DESCRIPTION)
    print_response(gaps)
    print("  ✓ Gaps passed")

    print_section("ALL TESTS PASSED")

except Exception as err:
    print(f"\n✗ Test failed: {err}")
    sys.exit(1)

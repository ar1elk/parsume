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


def print_result(label: str, value: object) -> None:
    print(f"  {label}: {value}")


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
    print_result("Name", parsed.personal_info.full_name if parsed.personal_info else None)
    print_result("Email", parsed.personal_info.email if parsed.personal_info else None)
    print_result("Seniority", parsed.seniority_level)
    print_result("Years", parsed.total_years_experience)
    print_result("Technical Skills", parsed.skills.technical if parsed.skills else None)
    print("  ✓ Parse passed")

    # 2. Score
    print_section("POST /resume/score")
    score = client.score(RESUME_PATH)
    print_result("Overall Score", score.overall_score)
    print_result("Grade", score.grade)
    print_result("ATS Friendly", score.ats_friendly)
    print_result("ATS Pass Rate", score.estimated_ats_pass_rate)
    print_result("Top Improvement", score.improvements[0] if score.improvements else None)
    print("  ✓ Score passed")

    # 3. Match
    print_section("POST /resume/match")
    match = client.match(RESUME_PATH, JOB_DESCRIPTION)
    print_result("Overall Score", match.overall_score)
    print_result("Verdict", match.verdict)
    print_result("Matched Skills", match.breakdown.skills.matched_skills)
    print_result("Missing Skills", match.breakdown.skills.missing_required_skills)
    print("  ✓ Match passed")

    # 4. Gaps
    print_section("POST /resume/gaps")
    gaps = client.gaps(RESUME_PATH, JOB_DESCRIPTION)
    print_result("Gap Score", gaps.total_gap_score)
    print_result("Readiness", gaps.overall_readiness)
    print_result("Critical Gaps", len(gaps.critical_gaps) if gaps.critical_gaps else 0)
    print_result("Action Plan", gaps.action_plan)
    print("  ✓ Gaps passed")

    print_section("ALL TESTS PASSED")

except Exception as err:
    print(f"\n✗ Test failed: {err}")
    sys.exit(1)

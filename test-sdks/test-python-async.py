"""
Cheetah-Res Python SDK Async Test

Prerequisites:
    1. Start the API:  npm run dev:api
    2. Generate an API key from the dashboard
    3. Place a resume PDF in this directory as "resume.pdf"
    4. Install the SDK:  pip install ../packages/sdk-python/dist/cheetah_res-0.1.0-py3-none-any.whl

Run:
    CHEETAH_RES_API_KEY=cr_live_... python test-sdks/test-python-async.py
"""

import asyncio
import dataclasses
import json
import os
import sys
import time

from cheetah_res import AsyncCheetahRes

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

async def main() -> None:
    client = AsyncCheetahRes(api_key=API_KEY, base_url=BASE_URL)

    print(f"Testing Cheetah-Res Python SDK (async) against {BASE_URL}")
    print(f"Resume: {RESUME_PATH}")

    # 1. Sequential tests
    print_section("POST /resume/parse (async)")
    parsed = await client.parse(RESUME_PATH)
    print_response(parsed)
    print("  ✓ Parse passed")

    print_section("POST /resume/score (async)")
    score = await client.score(RESUME_PATH)
    print_response(score)
    print("  ✓ Score passed")

    print_section("POST /resume/match (async)")
    match = await client.match(RESUME_PATH, JOB_DESCRIPTION)
    print_response(match)
    print("  ✓ Match passed")

    print_section("POST /resume/gaps (async)")
    gaps = await client.gaps(RESUME_PATH, JOB_DESCRIPTION)
    print_response(gaps)
    print("  ✓ Gaps passed")

    # 2. Concurrent test — all 4 endpoints at once
    print_section("CONCURRENT: all 4 endpoints in parallel")
    start = time.perf_counter()
    parse_task, score_task, match_task, gaps_task = await asyncio.gather(
        client.parse(RESUME_PATH),
        client.score(RESUME_PATH),
        client.match(RESUME_PATH, JOB_DESCRIPTION),
        client.gaps(RESUME_PATH, JOB_DESCRIPTION),
    )
    elapsed = time.perf_counter() - start
    print(f"  Parse: {parse_task.personal_info.full_name if parse_task.personal_info else 'N/A'}")
    print(f"  Score: {score_task.overall_score}/100 (grade {score_task.grade})")
    print(f"  Match: {match_task.overall_score}/100 ({match_task.verdict})")
    print(f"  Gaps:  readiness {gaps_task.overall_readiness}")
    print(f"  ✓ All 4 completed concurrently in {elapsed:.2f}s")

    print_section("ALL ASYNC TESTS PASSED")


try:
    asyncio.run(main())
except Exception as err:
    print(f"\n✗ Test failed: {err}")
    sys.exit(1)

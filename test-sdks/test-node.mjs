/**
 * Cheetah-Res Node.js SDK Test
 *
 * Prerequisites:
 *   1. Start the API:  npm run dev:api
 *   2. Generate an API key from the dashboard
 *   3. Place a resume PDF in this directory as "resume.pdf"
 *
 * Run:
 *   node test-sdks/test-node.mjs
 */

import { CheetahRes } from '../packages/sdk-node/dist/index.js';
import { readFileSync, existsSync } from 'fs';

const API_KEY = process.env.CHEETAH_RES_API_KEY ?? '';
const BASE_URL = process.env.CHEETAH_RES_BASE_URL ?? 'http://localhost:3000';
const RESUME_PATH = process.env.RESUME_PATH ?? 'test-sdks/resume.pdf';

const JOB_DESCRIPTION = `
We are looking for a Senior Software Engineer with 5+ years of experience
in TypeScript, Node.js, and React. The ideal candidate has experience with
cloud infrastructure (AWS or GCP), CI/CD pipelines, and has led a team of
at least 3 developers. Strong communication skills and experience with
agile methodologies are required. Experience with AI/ML is a plus.
`;

// ── Helpers ───────────────────────────────────────────

function printSection(title) {
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`  ${title}`);
  console.log('═'.repeat(60));
}

function printResult(label, value) {
  console.log(`  ${label}: ${JSON.stringify(value, null, 2)}`);
}

// ── Validation ────────────────────────────────────────

if (!API_KEY) {
  console.error('ERROR: Set CHEETAH_RES_API_KEY environment variable');
  console.error('  export CHEETAH_RES_API_KEY=cr_live_...');
  process.exit(1);
}

if (!existsSync(RESUME_PATH)) {
  console.error(`ERROR: Resume file not found at "${RESUME_PATH}"`);
  console.error('  Place a PDF resume at test-sdks/resume.pdf');
  console.error('  Or set RESUME_PATH=/path/to/resume.pdf');
  process.exit(1);
}

// ── Test ──────────────────────────────────────────────

const client = new CheetahRes({ apiKey: API_KEY, baseUrl: BASE_URL });
const resumeBuffer = readFileSync(RESUME_PATH);

console.log(`Testing Cheetah-Res Node.js SDK against ${BASE_URL}`);
console.log(`Resume: ${RESUME_PATH}`);

try {
  // 1. Parse
  printSection('POST /resume/parse');
  const parsed = await client.parse({ file: resumeBuffer });
  printResult('Name', parsed.personal_info?.full_name);
  printResult('Email', parsed.personal_info?.email);
  printResult('Seniority', parsed.seniority_level);
  printResult('Years', parsed.total_years_experience);
  printResult('Technical Skills', parsed.skills?.technical);
  console.log('  ✓ Parse passed');

  // 2. Score
  printSection('POST /resume/score');
  const score = await client.score({ file: resumeBuffer });
  printResult('Overall Score', score.overall_score);
  printResult('Grade', score.grade);
  printResult('ATS Friendly', score.ats_friendly);
  printResult('ATS Pass Rate', score.estimated_ats_pass_rate);
  printResult('Top Improvement', score.improvements?.[0]);
  console.log('  ✓ Score passed');

  // 3. Match
  printSection('POST /resume/match');
  const match = await client.match({
    file: resumeBuffer,
    jobDescription: JOB_DESCRIPTION,
  });
  printResult('Overall Score', match.overall_score);
  printResult('Verdict', match.verdict);
  printResult('Matched Skills', match.breakdown?.skills?.matched_skills);
  printResult('Missing Skills', match.breakdown?.skills?.missing_required_skills);
  console.log('  ✓ Match passed');

  // 4. Gaps
  printSection('POST /resume/gaps');
  const gaps = await client.gaps({
    file: resumeBuffer,
    jobDescription: JOB_DESCRIPTION,
  });
  printResult('Gap Score', gaps.total_gap_score);
  printResult('Readiness', gaps.overall_readiness);
  printResult('Critical Gaps', gaps.critical_gaps?.length);
  printResult('Action Plan', gaps.action_plan);
  console.log('  ✓ Gaps passed');

  printSection('ALL TESTS PASSED');
} catch (err) {
  console.error('\n✗ Test failed:', err.message);
  if (err.statusCode) {
    console.error('  Status:', err.statusCode);
    console.error('  Error:', err.errorType ?? err.error);
  }
  process.exit(1);
}

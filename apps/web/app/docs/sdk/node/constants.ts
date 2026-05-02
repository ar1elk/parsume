export const SDK_NAME = 'Node.js';
export const PACKAGE_NAME = '@parsume/sdk';
export const INSTALL_COMMAND = 'npm install @parsume/sdk';

export const SETUP_EXAMPLE = `import { Parsume } from '@parsume/sdk';

const client = new Parsume({
  apiKey: process.env.PARSUME_API_KEY,
  // baseUrl: 'https://custom-api-url.com', // optional, defaults to Parsume API
});`;

export const PARSE_EXAMPLE = `import { Parsume } from '@parsume/sdk';

const client = new Parsume({
  apiKey: process.env.PARSUME_API_KEY,
});

const parsed = await client.parse({
  file: 'resume.pdf',
});

console.log(parsed.personal_info?.full_name);   // "Jane Doe"
console.log(parsed.skills?.technical);          // ["TypeScript", "Python", "Go"]
console.log(parsed.total_years_experience);     // 8
console.log(parsed.seniority_level);            // "senior"`;

export const MATCH_EXAMPLE = `const result = await client.match({
  file: 'resume.pdf',
  jobDescription: \`
    Senior Full Stack Developer
    Requirements: React, Node.js, PostgreSQL, 5+ years experience
  \`,
});

console.log(result.overall_score);                            // 82
console.log(result.verdict);                                  // "good_match"
console.log(result.breakdown.skills.matched_skills);          // ["TypeScript", "React", ...]
console.log(result.breakdown.skills.missing_required_skills); // ["Kubernetes"]
console.log(result.recommendation);`;

export const GAPS_EXAMPLE = `const gaps = await client.gaps({
  file: 'resume.pdf',
  jobDescription: \`
    Senior Full Stack Developer
    Requirements: React, Node.js, PostgreSQL, 5+ years experience
  \`,
});

console.log(gaps.overall_readiness);   // "3_6_months"
console.log(gaps.total_gap_score);     // 25

for (const gap of gaps.critical_gaps) {
  console.log(gap.skill, '-', gap.how_to_bridge);
}`;

export const SCORE_EXAMPLE = `const score = await client.score({
  file: 'resume.pdf',
});

console.log(score.overall_score);                   // 78
console.log(score.grade);                           // "B"
console.log(score.ats_friendly);                    // true
console.log(score.section_scores.summary.score);    // 65
console.log(score.section_scores.summary.issues);   // ["Too generic..."]

for (const improvement of score.improvements) {
  console.log(improvement.priority, improvement.suggestion);
}`;

export const ERROR_HANDLING_EXAMPLE = `import { Parsume, ParsumeError } from '@parsume/sdk';

const client = new Parsume({
  apiKey: process.env.PARSUME_API_KEY,
});

try {
  const parsed = await client.parse({
    file: 'resume.pdf',
  });
} catch (error) {
  if (error instanceof ParsumeError) {
    console.error(error.statusCode);  // HTTP status code
    console.error(error.message);     // Error message
    console.error(error.errorType);   // Error type
  }
}`;

export const FILE_INPUT_EXAMPLE = `// From file path (reads file automatically)
await client.parse({ file: 'resume.pdf' });

// From Buffer
import { readFileSync } from 'fs';
const buffer = readFileSync('resume.pdf');
await client.parse({ file: buffer });

// From Blob (e.g., from a web form)
const blob = new Blob([buffer], { type: 'application/pdf' });
await client.parse({ file: blob });`;

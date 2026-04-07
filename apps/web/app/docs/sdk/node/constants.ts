export const SDK_NAME = 'Node.js';
export const PACKAGE_NAME = '@parsume/sdk';
export const INSTALL_COMMAND = 'npm install @parsume/sdk';

export const SETUP_EXAMPLE = `import { Parsume } from '@parsume/sdk';

const client = new Parsume({
  apiKey: process.env.PARSUME_API_KEY,
});`;

export const PARSE_EXAMPLE = `import { Parsume } from '@parsume/sdk';

const client = new Parsume({
  apiKey: process.env.PARSUME_API_KEY,
});

const parsed = await client.parse({
  file: 'resume.pdf',
});

console.log(parsed.personal_info?.full_name);
console.log(parsed.skills?.technical);
console.log(parsed.experience);`;

export const MATCH_EXAMPLE = `const result = await client.match({
  file: 'resume.pdf',
  jobDescription: \`
    Senior Full Stack Developer
    Requirements: React, Node.js, PostgreSQL, 5+ years experience
  \`,
});

console.log(result.match_score);
console.log(result.matching_skills);
console.log(result.missing_skills);`;

export const GAPS_EXAMPLE = `const gaps = await client.gaps({
  file: 'resume.pdf',
  jobDescription: \`
    Senior Full Stack Developer
    Requirements: React, Node.js, PostgreSQL, 5+ years experience
  \`,
});

console.log(gaps.readiness);
for (const gap of gaps.gaps) {
  console.log(gap.skill, '-', gap.recommendation);
}`;

export const SCORE_EXAMPLE = `const score = await client.score({
  file: 'resume.pdf',
});

console.log(score.overall_score);
for (const section of score.sections) {
  console.log(section.name, section.score);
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

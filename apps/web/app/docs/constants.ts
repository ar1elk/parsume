import { API_URL } from '@/lib/constants';

export const SWAGGER_URL = `${API_URL}/docs`;

export const PARSE_ENDPOINT = '/resume/parse';
export const MATCH_ENDPOINT = '/resume/match';
export const GAPS_ENDPOINT = '/resume/gaps';
export const SCORE_ENDPOINT = '/resume/score';

export const ENDPOINTS = [
  {
    method: 'POST',
    path: PARSE_ENDPOINT,
    description: 'Extract structured data from a resume (PDF or DOCX)',
  },
  {
    method: 'POST',
    path: MATCH_ENDPOINT,
    description:
      'Match a resume against a job description and get a compatibility score',
  },
  {
    method: 'POST',
    path: GAPS_ENDPOINT,
    description:
      'Analyze skill gaps between a resume and a job description with actionable recommendations',
  },
  {
    method: 'POST',
    path: SCORE_ENDPOINT,
    description:
      'Score resume quality and ATS readiness with section-by-section breakdown',
  },
];

export const NODE_INSTALL = 'npm install @parsume/sdk';
export const PYTHON_INSTALL = 'pip install parsume';

export const NODE_EXAMPLE = `import { Parsume } from '@parsume/sdk';
import { readFileSync } from 'fs';

const client = new Parsume({
  apiKey: 'YOUR_API_KEY',
});

const parsed = await client.parse({
  file: readFileSync('resume.pdf'),
  filename: 'resume.pdf',
});

console.log(parsed.personal_info?.full_name);
console.log(parsed.skills?.technical);`;

export const PYTHON_EXAMPLE = `from parsume import Parsume

client = Parsume(api_key="YOUR_API_KEY")

parsed = client.parse("resume.pdf")

print(parsed.personal_info.full_name)
print(parsed.skills.technical)`;

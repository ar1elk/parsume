import { API_URL } from '@/lib/constants';

export const SWAGGER_URL = `${API_URL}/docs`;

export const PARSE_ENDPOINT = '/resume/parse';
export const MATCH_ENDPOINT = '/resume/match';
export const GAPS_ENDPOINT = '/resume/gaps';
export const SCORE_ENDPOINT = '/resume/score';

export const ENDPOINTS = [
  {
    id: 'parse',
    method: 'POST',
    path: PARSE_ENDPOINT,
    description: 'Extract structured data from a resume (PDF or DOCX)',
  },
  {
    id: 'match',
    method: 'POST',
    path: MATCH_ENDPOINT,
    description:
      'Match a resume against a job description and get a compatibility score',
  },
  {
    id: 'gaps',
    method: 'POST',
    path: GAPS_ENDPOINT,
    description:
      'Analyze skill gaps between a resume and a job description with actionable recommendations',
  },
  {
    id: 'score',
    method: 'POST',
    path: SCORE_ENDPOINT,
    description:
      'Score resume quality and ATS readiness with section-by-section breakdown',
  },
] as const;

export const NODE_INSTALL = 'npm install @parsume/sdk';
export const PYTHON_INSTALL = 'pip install parsume';

export const NODE_EXAMPLE = `import { Parsume } from '@parsume/sdk';

const client = new Parsume({
  apiKey: process.env.PARSUME_API_KEY,
});

const parsed = await client.parse({
  file: 'resume.pdf',
});

console.log(parsed.personal_info?.full_name);
console.log(parsed.skills?.technical);`;

export const PYTHON_EXAMPLE = `import os
from parsume import Parsume

client = Parsume(api_key=os.environ["PARSUME_API_KEY"])

parsed = client.parse("resume.pdf")

print(parsed.personal_info.full_name)
print(parsed.skills.technical)`;

export const SDK_ROUTES = {
  NODE: '/docs/sdk/node',
  PYTHON: '/docs/sdk/python',
} as const;

export const SDK_NAV = [
  { label: 'Node.js', href: SDK_ROUTES.NODE },
  { label: 'Python', href: SDK_ROUTES.PYTHON },
] as const;

/** Landing page Node.js example — verbatim from the website. */

import { CheetahRes } from '../packages/sdk-node/dist/index.js';
import { readFileSync } from 'fs';

const API_KEY = process.env.CHEETAH_RES_API_KEY ?? '';
if (!API_KEY) {
  console.error('Set CHEETAH_RES_API_KEY env var');
  process.exit(1);
}

const client = new CheetahRes({
  apiKey: API_KEY,
  baseUrl: 'http://localhost:3000',
});

const parsed = await client.parse({
  file: readFileSync('test-sdks/resume.pdf'),
  filename: 'resume.pdf',
});

console.log(parsed.personal_info?.full_name);
console.log(parsed.skills?.technical);

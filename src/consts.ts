export const DEFAULT_MAX_FILE_SIZE_MB = '10';
export const DEFAULT_MAX_FILE_SIZE_MB_FALLBACK = 10;
export const MB_TO_BYTES_CONVERSION = 1024 ** 2;
export const CONVERSION_RADIX = 10;

export const PDF_MIME_TYPE = 'application/pdf';
export const MSWORD_MIME_TYPE = 'application/msword';
export const NEW_WORD_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export const ACCEPTED_FILE_FORMATS = ['PDF', 'DOCX'];

export const DEFAULT_LISTENING_PORT = 3000;
export const CORS_ENABLED_METHODS = ['GET', 'POST'];
export const ALLOWED_HEADERS = [
  'Content-Type',
  'Authorization',
  'X-RapidAPI-Key',
];

export const API_DESCRIPTION = `## AI-Powered Resume Intelligence API

Parse, score, and match resumes against job descriptions using Claude AI.

### Endpoints
- **POST /resume/parse** — Extract structured data from PDF or DOCX resume
- **POST /resume/match** — Score a resume against a job description
- **POST /resume/gaps** — Identify skills missing vs a job description  
- **POST /resume/score** — Get ATS quality score + improvement tips

### File Support
Accepts **PDF** and **DOCX** files up to 10MB.

### Authentication
Pass your API key in the \`X-RapidAPI-Key\` header (when using RapidAPI) 
or \`Authorization: Bearer <key>\` for direct access.
      `;
export const API_VERSION = '1.0.0';

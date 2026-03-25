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
export const ALLOWED_HEADERS = ['Content-Type', 'Authorization'];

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
Pass your API key in the \`Authorization: Bearer <key>\` for direct access.`;

export const API_VERSION = '1.0.0';

export const ANTHROPIC_CLIENT_TOKEN = 'ANTHROPIC_CLIENT';
export const ANTHROPIC_MODEL_TOKEN = 'ANTHROPIC_MODEL';
export const GEMINI_CLIENT_TOKEN = 'GEMINI_CLIENT';
export const GEMINI_MODEL_TOKEN = 'GEMINI_MODEL';
export const AI_SERVICE_TOKEN = 'AI_SERVICE';

export const MAX_FILE_SIZE_BYTES_TOKEN = 'MAX_FILE_SIZE_BYTES';
export const TEXT_RESOLVER_TOKEN = 'TEXT_RESOLVER';

export const DOCUMENT_SERVICE_TOKEN = 'DOCUMENT_SERVICE';
export const SUPABASE_CLIENT_TOKEN = 'SUPABASE_CLIENT';

export const BEARER_PREFIX = 'Bearer ';
export const BEARER_PREFIX_LENGTH = 7;

export const SUPABASE_NOT_FOUND_CODE = 'PGRST116';

export const REDIS_CLIENT_TOKEN = 'REDIS_CLIENT';

export const THROTTLE_TTL_MS = 60_000;
export const THROTTLE_LIMIT = 30;

export const MAX_ANTHROPIC_TOKENS = 4096;
export const USER_ROLE = 'user';

export const TEXT_CONTENT_TYPE = 'text';
export const JSON_SYSTEM_PROMPT =
  'CRITICAL: Respond with ONLY valid JSON. No markdown, no backticks, no explanation. Pure JSON only.';

export const RESUME_ROUTE_PREFIX = 'resume';
export const RESUME_API_SUMMARY = 'Parse resume into structured JSON';
export const RESUME_API_PARSE_DESCRIPTION = `Upload a PDF or DOCX resume and receive fully structured JSON containing:
- Personal info (name, email, phone, LinkedIn, GitHub, etc.)
- Work experience with achievements and technologies
- Education history
- Skills categorized by type (technical, frameworks, tools, soft skills, certifications)
- Projects
- Languages with proficiency
- Total years of experience
- Seniority level estimate`;

export const RESUME_API_MATCH_SUMMARY =
  'Score resume against a job description';
export const RESUME_API_MATCH_DESCRIPTION = `Upload a resume and provide a job description to get:
- Overall match score (0-100)
- Match verdict (strong_match, good_match, partial_match, weak_match, no_match)
- Detailed breakdown: skills match, experience match, education match, industry match
- Matched and missing skills (required vs preferred)
- Strengths and weaknesses
- Recruiter-style recommendation`;

export const RESUME_API_GAPS_SUMMARY =
  'Identify skill and experience gaps vs job requirements';
export const RESUME_API_GAPS_DESCRIPTION = `Upload a resume and job description to get a detailed gap analysis:
- Critical gaps with importance level (required vs preferred)
- Candidate's current level vs required level per skill
- Actionable "how to bridge" suggestions with estimated learning time
- Recommended learning resources
- Experience gaps with bridging strategies
- Overall readiness timeline (ready_now, 1-3 months, 3-6 months, etc.)
- Prioritized action plan`;
export const RESUME_API_SCORE_SUMMARY =
  'Score resume quality and ATS-friendliness';
export const RESUME_API_SCORE_DESCRIPTION = `Upload a resume to get a comprehensive quality assessment:
- Overall score (0-100) and letter grade (A-F)
- ATS (Applicant Tracking System) friendliness check
- Section-by-section scores: contact info, summary, experience, education, skills, formatting
- Specific ATS issues that could cause rejection
- Prioritized improvement suggestions (high/medium/low)
- Detected keywords
- Estimated ATS pass rate`;

export const MAX_RESUME_TEXT_LENGTH = 30_000;

export const MIN_JOB_DESCRIPTION_LENGTH = 50;
export const MAX_JOB_DESCRIPTION_LENGTH = 10000;

export const API_PARSE_BODY = {
  schema: {
    type: 'object',
    required: ['resume'],
    properties: {
      resume: {
        type: 'string',
        format: 'binary',
        description: 'PDF or DOCX resume file (max 10MB)',
      },
    },
  },
};
export const API_MATCH_BODY = {
  schema: {
    type: 'object',
    required: ['resume', 'job_description'],
    properties: {
      resume: {
        type: 'string',
        format: 'binary',
        description: 'PDF or DOCX resume file (max 10MB)',
      },
      job_description: {
        type: 'string',
        description: 'Full job description text (min 50 characters)',
        example: 'We are looking for a Senior React Developer with 5+ years...',
      },
    },
  },
};

export const API_GAPS_BODY = {
  schema: {
    type: 'object',
    required: ['resume', 'job_description'],
    properties: {
      resume: {
        type: 'string',
        format: 'binary',
        description: 'PDF or DOCX resume file (max 10MB)',
      },
      job_description: {
        type: 'string',
        description: 'Full job description text (min 50 characters)',
        example: 'We are looking for a Senior React Developer with 5+ years...',
      },
    },
  },
};

export const API_SCORE_BODY = {
  schema: {
    type: 'object',
    required: ['resume'],
    properties: {
      resume: {
        type: 'string',
        format: 'binary',
        description: 'PDF or DOCX resume file (max 10MB)',
      },
    },
  },
};

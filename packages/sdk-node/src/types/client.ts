export interface CheetahResOptions {
  apiKey: string;
  baseUrl?: string;
}

export interface ResumeInput {
  /** File content: a path string, Buffer, or Blob */
  file: string | Buffer | Blob;
  /** Optional filename with extension (e.g. "resume.pdf"). Defaults to "resume.pdf". */
  filename?: string;
}

export interface JobMatchInput extends ResumeInput {
  jobDescription: string;
}

export interface ApiError {
  statusCode: number;
  message: string;
  error: string;
}

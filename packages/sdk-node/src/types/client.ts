export interface CheetahResOptions {
  apiKey: string;
  baseUrl?: string;
}

export interface ResumeInput {
  /** File content: a path string, Buffer, or Blob */
  file: string | Buffer | Blob;
}

export interface JobMatchInput extends ResumeInput {
  jobDescription: string;
}

export interface ApiError {
  statusCode: number;
  message: string;
  error: string;
}

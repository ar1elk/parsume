import { readFileSync } from "fs";
import { extname } from "path";
import {
  API_KEY_REQUIRED,
  AUTH_HEADER,
  BEARER_PREFIX,
  DEFAULT_BASE_URL,
  GAPS_ENDPOINT,
  JOB_DESCRIPTION_FIELD_NAME,
  MATCH_ENDPOINT,
  PARSE_ENDPOINT,
  RESUME_FIELD_NAME,
  SCORE_ENDPOINT,
  UNKNOWN_ERROR,
  UNKNOWN_ERROR_TYPE,
} from "./constants";

const MIME_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};
const MIME_TO_EXT: Record<string, string> = {
  "application/pdf": ".pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    ".docx",
};

/** Detect MIME type from file magic bytes. */
function detectMime(bytes: Uint8Array): string | undefined {
  // PDF: starts with %PDF
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46
  ) {
    return "application/pdf";
  }
  // DOCX (ZIP): starts with PK\x03\x04
  if (
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  ) {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  return undefined;
}

import { ParsumeError } from "./errors";
import type {
  ParsumeOptions,
  GapsResponse,
  JobMatchInput,
  MatchResponse,
  ParseResponse,
  ResumeInput,
  ScoreResponse,
} from "./types";

export class Parsume {
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(options: ParsumeOptions) {
    if (!options.apiKey) {
      throw new Error(API_KEY_REQUIRED);
    }
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
  }

  async parse(input: ResumeInput): Promise<ParseResponse> {
    return this.sendResume<ParseResponse>(PARSE_ENDPOINT, input);
  }

  async match(input: JobMatchInput): Promise<MatchResponse> {
    return this.sendResumeWithJob<MatchResponse>(MATCH_ENDPOINT, input);
  }

  async gaps(input: JobMatchInput): Promise<GapsResponse> {
    return this.sendResumeWithJob<GapsResponse>(GAPS_ENDPOINT, input);
  }

  async score(input: ResumeInput): Promise<ScoreResponse> {
    return this.sendResume<ScoreResponse>(SCORE_ENDPOINT, input);
  }

  private async sendResume<T>(
    endpoint: string,
    input: ResumeInput,
  ): Promise<T> {
    const form = this.buildForm(input);
    return this.request<T>(endpoint, form);
  }

  private async sendResumeWithJob<T>(
    endpoint: string,
    input: JobMatchInput,
  ): Promise<T> {
    const form = this.buildForm(input);
    form.append(JOB_DESCRIPTION_FIELD_NAME, input.jobDescription);
    return this.request<T>(endpoint, form);
  }

  private buildForm(input: ResumeInput): FormData {
    const form = new FormData();
    let blob: Blob;
    let filename = "resume";

    if (typeof input.file === "string") {
      filename = input.file.split("/").pop() ?? filename;
      const buffer = new Uint8Array(readFileSync(input.file));
      const mime = MIME_TYPES[extname(input.file).toLowerCase()];
      blob = new Blob([buffer], mime ? { type: mime } : undefined);
    } else if (input.file instanceof Blob) {
      blob = input.file;
    } else {
      const bytes = new Uint8Array(input.file);
      const mime = detectMime(bytes);
      blob = new Blob([bytes], mime ? { type: mime } : undefined);
      if (mime) {
        const ext = MIME_TO_EXT[mime];
        if (ext) filename = `resume${ext}`;
      }
    }

    form.append(RESUME_FIELD_NAME, blob, filename);
    return form;
  }

  private async request<T>(endpoint: string, body: FormData): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        [AUTH_HEADER]: `${BEARER_PREFIX} ${this.apiKey}`,
      },
      body,
    });

    const data = (await response.json()) as Record<string, unknown>;

    if (!response.ok) {
      throw new ParsumeError(
        response.status,
        (data.message as string) ?? UNKNOWN_ERROR,
        (data.error as string) ?? UNKNOWN_ERROR_TYPE,
      );
    }

    return data as T;
  }
}

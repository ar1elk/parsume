import { readFileSync } from "fs";
import { CheetahResError } from "./errors";
import {
  DEFAULT_BASE_URL,
  PARSE_ENDPOINT,
  MATCH_ENDPOINT,
  GAPS_ENDPOINT,
  SCORE_ENDPOINT,
  RESUME_FIELD_NAME,
  JOB_DESCRIPTION_FIELD_NAME,
  AUTH_HEADER,
  BEARER_PREFIX,
  DEFAULT_FILENAME,
  API_KEY_REQUIRED,
  UNKNOWN_ERROR,
  UNKNOWN_ERROR_TYPE,
} from "./constants";
import type {
  CheetahResOptions,
  GapsResponse,
  JobMatchInput,
  MatchResponse,
  ParseResponse,
  ResumeInput,
  ScoreResponse,
} from "./types";

export class CheetahRes {
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(options: CheetahResOptions) {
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

  private async sendResume<T>(endpoint: string, input: ResumeInput): Promise<T> {
    const form = this.buildForm(input);
    return this.request<T>(endpoint, form);
  }

  private async sendResumeWithJob<T>(endpoint: string, input: JobMatchInput): Promise<T> {
    const form = this.buildForm(input);
    form.append(JOB_DESCRIPTION_FIELD_NAME, input.jobDescription);
    return this.request<T>(endpoint, form);
  }

  private buildForm(input: ResumeInput): FormData {
    const form = new FormData();
    let blob: Blob;

    if (typeof input.file === "string") {
      // File path — read from disk
      const buffer = readFileSync(input.file);
      blob = new Blob([buffer]);
    } else if (input.file instanceof Blob) {
      blob = input.file;
    } else {
      blob = new Blob([input.file]);
    }

    form.append(RESUME_FIELD_NAME, blob, input.filename ?? DEFAULT_FILENAME);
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
      throw new CheetahResError(
        response.status,
        (data.message as string) ?? UNKNOWN_ERROR,
        (data.error as string) ?? UNKNOWN_ERROR_TYPE
      );
    }

    return data as T;
  }
}

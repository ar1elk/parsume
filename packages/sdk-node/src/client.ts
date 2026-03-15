import { CheetahResError } from "./errors";
import type {
  CheetahResOptions,
  GapsResponse,
  JobMatchInput,
  MatchResponse,
  ParseResponse,
  ResumeInput,
  ScoreResponse,
} from "./types";

const DEFAULT_BASE_URL = "https://api.cheetah-res.com";
const PARSE_ENDPOINT = "/resume/parse";
const MATCH_ENDPOINT = "/resume/match";
const GAPS_ENDPOINT = "/resume/gaps";
const SCORE_ENDPOINT = "/resume/score";
const RESUME_FIELD_NAME = "resume";
const JOB_DESCRIPTION_FIELD_NAME = "job_description";
const AUTH_HEADER = "Authorization";
const BEARER_PREFIX = "Bearer";

export class CheetahRes {
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(options: CheetahResOptions) {
    if (!options.apiKey) {
      throw new Error("apiKey is required");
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
    const blob =
      input.file instanceof Blob
        ? input.file
        : new Blob([input.file]);
    form.append(RESUME_FIELD_NAME, blob, input.filename);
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
        (data.message as string) ?? "Unknown error",
        (data.error as string) ?? "UnknownError"
      );
    }

    return data as T;
  }
}

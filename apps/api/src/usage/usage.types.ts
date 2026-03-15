export interface UsageResponse {
  plan: string;
  requestsUsed: number;
  requestsLimit: number;
  isLifetime: boolean;
  periodStart: string | null;
  periodEnd: string | null;
}

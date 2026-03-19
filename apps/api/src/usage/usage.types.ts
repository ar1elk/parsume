export interface UsageResponse {
  plan: string;
  requestsUsed: number;
  requestsLimit: number;
  isStarterPack: boolean;
  periodStart: string | null;
  periodEnd: string | null;
}

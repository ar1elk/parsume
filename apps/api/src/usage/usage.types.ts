export interface UsageResponse {
  plan: string;
  requestsUsed: number;
  requestsLimit: number;
  isStarterPack: boolean;
  periodStart: string | null;
  periodEnd: string | null;
  overageCount: number;
  overageCostPerRequest: number | null;
  walletBalance: number;
  subscriptionStatus: string;
  pendingPlanTier: string | null;
}

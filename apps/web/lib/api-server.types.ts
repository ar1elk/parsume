export interface ApiKeyResponse {
  id: string;
  key: string;
  prefix: string;
  name: string;
  createdAt: string;
}

export interface ApiKeyListItem {
  id: string;
  prefix: string;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
  revoked: boolean;
}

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

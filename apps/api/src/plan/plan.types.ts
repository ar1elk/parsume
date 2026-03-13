export enum PlanTier {
  FREE = 'free',
  BASIC = 'basic',
  PRO = 'pro',
}

export interface PlanLimits {
  requestsPerMonth: number;
  totalRequests: number | null;
}

export const PLAN_LIMITS: Record<PlanTier, PlanLimits> = {
  [PlanTier.FREE]: {
    requestsPerMonth: 0,
    totalRequests: 20,
  },
  [PlanTier.BASIC]: {
    requestsPerMonth: 500,
    totalRequests: null,
  },
  [PlanTier.PRO]: {
    requestsPerMonth: 2000,
    totalRequests: null,
  },
};

/**
 * Pricing & cost audit trail.
 * Model: claude-haiku-4-5-20251001
 * Anthropic pricing: Input $1.00/MTok, Output $5.00/MTok
 *
 * Worst-case per-request cost:
 *   Input:  10,455 tokens → $0.0105
 *   Output:  4,096 tokens → $0.0205
 *   Total: ~$0.031/req
 *
 * Realistic average per-request cost: ~$0.012/req
 *
 * Update these values when plan prices or AI model costs change.
 */
export interface PlanPricing {
  pricePerMonth: number;
  maxAiCostPerMonth: number;
  avgAiCostPerMonth: number;
  worstCaseMarginPercent: number;
  avgCaseMarginPercent: number;
}

export const WORST_CASE_COST_PER_REQUEST = 0.031;
export const AVG_COST_PER_REQUEST = 0.012;

export const PLAN_PRICING: Record<PlanTier, PlanPricing> = {
  [PlanTier.FREE]: {
    pricePerMonth: 0,
    maxAiCostPerMonth: 0.62, // 20 lifetime requests × $0.031/req (one-time CAC)
    avgAiCostPerMonth: 0.24, // 20 × $0.012/req
    worstCaseMarginPercent: -100,
    avgCaseMarginPercent: -100,
  },
  [PlanTier.BASIC]: {
    pricePerMonth: 19,
    maxAiCostPerMonth: 15.5, // 500 × $0.031/req
    avgAiCostPerMonth: 6, // 500 × $0.012/req
    worstCaseMarginPercent: 18.4, // (19 - 15.5) / 19 × 100
    avgCaseMarginPercent: 68.4, // (19 - 6) / 19 × 100
  },
  [PlanTier.PRO]: {
    pricePerMonth: 59,
    maxAiCostPerMonth: 62, // 2000 × $0.031/req
    avgAiCostPerMonth: 24, // 2000 × $0.012/req
    worstCaseMarginPercent: -5.1, // (59 - 62) / 59 × 100 — theoretically negative but statistically impossible
    avgCaseMarginPercent: 59.3, // (59 - 24) / 59 × 100
  },
};

export interface UserPlan {
  user_id: string;
  plan_tier: PlanTier;
  requests_per_month: number;
  total_requests: number | null;
}

export interface UsageLog {
  user_id: string;
  endpoint: string;
  created_at: string;
}

export enum PlanTier {
  UNPAID = 'unpaid',
  STARTER_PACK = 'starter_pack',
  STARTER = 'starter',
  PRO = 'pro',
  BUSINESS = 'business',
}

export interface PlanLimits {
  requestsPerMonth: number;
  totalRequests: number | null;
}

export const PLAN_LIMITS: Record<PlanTier, PlanLimits> = {
  [PlanTier.UNPAID]: {
    requestsPerMonth: 0,
    totalRequests: 0,
  },
  [PlanTier.STARTER_PACK]: {
    requestsPerMonth: 0,
    totalRequests: 50,
  },
  [PlanTier.STARTER]: {
    requestsPerMonth: 500,
    totalRequests: null,
  },
  [PlanTier.PRO]: {
    requestsPerMonth: 2500,
    totalRequests: null,
  },
  [PlanTier.BUSINESS]: {
    requestsPerMonth: 7000,
    totalRequests: null,
  },
};

/**
 * Overage cost per request for subscription tiers. null = no overage (hard cap).
 * Must always exceed worst-case AI cost ($0.031/req) to guarantee profitability.
 */
export const OVERAGE_COST_PER_REQUEST: Record<PlanTier, number | null> = {
  [PlanTier.UNPAID]: null,
  [PlanTier.STARTER_PACK]: null,
  [PlanTier.STARTER]: 0.07,
  [PlanTier.PRO]: 0.05,
  [PlanTier.BUSINESS]: 0.05,
};

/** Per-tier rate limits (requests per minute). */
export const RATE_LIMITS_PER_MINUTE: Record<PlanTier, number> = {
  [PlanTier.UNPAID]: 0,
  [PlanTier.STARTER_PACK]: 10,
  [PlanTier.STARTER]: 30,
  [PlanTier.PRO]: 60,
  [PlanTier.BUSINESS]: 120,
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
  [PlanTier.UNPAID]: {
    pricePerMonth: 0,
    maxAiCostPerMonth: 0,
    avgAiCostPerMonth: 0,
    worstCaseMarginPercent: 0,
    avgCaseMarginPercent: 0,
  },
  [PlanTier.STARTER_PACK]: {
    pricePerMonth: 5, // one-time, not monthly
    maxAiCostPerMonth: 1.55, // 50 × $0.031
    avgAiCostPerMonth: 0.6, // 50 × $0.012
    worstCaseMarginPercent: 69, // (5 - 1.55) / 5 × 100
    avgCaseMarginPercent: 88, // (5 - 0.6) / 5 × 100
  },
  [PlanTier.STARTER]: {
    pricePerMonth: 29,
    maxAiCostPerMonth: 15.5, // 500 × $0.031
    avgAiCostPerMonth: 6, // 500 × $0.012
    worstCaseMarginPercent: 46.6, // (29 - 15.5) / 29 × 100
    avgCaseMarginPercent: 79.3, // (29 - 6) / 29 × 100
  },
  [PlanTier.PRO]: {
    pricePerMonth: 79,
    maxAiCostPerMonth: 77.5, // 2500 × $0.031
    avgAiCostPerMonth: 30, // 2500 × $0.012
    worstCaseMarginPercent: 1.9, // (79 - 77.5) / 79 × 100 — thin; overage revenue helps
    avgCaseMarginPercent: 62, // (79 - 30) / 79 × 100
  },
  [PlanTier.BUSINESS]: {
    pricePerMonth: 199,
    maxAiCostPerMonth: 217, // 7000 × $0.031 — worst-case exceeds price; avg is profitable
    avgAiCostPerMonth: 84, // 7000 × $0.012
    worstCaseMarginPercent: -9, // Relies on avg usage + overage revenue
    avgCaseMarginPercent: 57.8, // (199 - 84) / 199 × 100
  },
};

import type { Database } from 'src/types/database.types';

export type UserPlanRow = Database['public']['Tables']['user_plans']['Row'];
export type UserPlanInsert =
  Database['public']['Tables']['user_plans']['Insert'];
export type UsageLogRow = Database['public']['Tables']['usage_logs']['Row'];

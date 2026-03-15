export const PLAN_TIERS = {
  FREE: 'free',
  BASIC: 'basic',
  PRO: 'pro',
  ENTERPRISE: 'enterprise',
} as const;

export interface Plan {
  tier: string;
  name: string;
  price: string;
  period: string;
  features: string[];
  popular?: boolean;
}

export const PLANS: Plan[] = [
  {
    tier: PLAN_TIERS.FREE,
    name: 'Trial',
    price: '$0',
    period: '',
    features: [
      '20 total requests',
      'Access to all 4 endpoints',
      'No credit card required',
    ],
  },
  {
    tier: PLAN_TIERS.BASIC,
    name: 'Basic',
    price: '$29',
    period: '/month',
    features: ['500 requests/month', 'Email support', 'Standard rate limit'],
  },
  {
    tier: PLAN_TIERS.PRO,
    name: 'Pro',
    price: '$69',
    period: '/month',
    popular: true,
    features: ['2,000 requests/month', 'Priority support', '2x rate limit'],
  },
  {
    tier: PLAN_TIERS.ENTERPRISE,
    name: 'Enterprise',
    price: '$199',
    period: '/month',
    features: [
      '5,000 requests/month',
      'Priority email support',
      '5x rate limit',
      'SLA guarantee',
    ],
  },
];

export const TIER_ORDER: string[] = [
  PLAN_TIERS.FREE,
  PLAN_TIERS.BASIC,
  PLAN_TIERS.PRO,
  PLAN_TIERS.ENTERPRISE,
];

export const PLAN_TIERS = {
  FREE: 'starter',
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
    name: 'Starter Pack',
    price: '$5',
    period: ' one-time',
    features: [
      '50 API requests',
      'Access to all 4 endpoints',
      'One-time purchase',
    ],
  },
  {
    tier: PLAN_TIERS.BASIC,
    name: 'Starter',
    price: '$29',
    period: '/month',
    features: ['500 requests/month', 'Email support', 'Standard rate limit'],
  },
  {
    tier: PLAN_TIERS.PRO,
    name: 'Pro',
    price: '$79',
    period: '/month',
    popular: true,
    features: ['2,000 requests/month', 'Priority support', '2x rate limit'],
  },
  {
    tier: PLAN_TIERS.ENTERPRISE,
    name: 'Business',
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

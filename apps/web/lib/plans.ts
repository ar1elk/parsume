export const PLAN_TIERS = {
  UNPAID: 'unpaid',
  STARTER_PACK: 'starter_pack',
  STARTER: 'starter',
  PRO: 'pro',
  BUSINESS: 'business',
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
    tier: PLAN_TIERS.STARTER_PACK,
    name: 'Starter Pack',
    price: '$5',
    period: ' one-time',
    features: [
      '50 API requests',
      'Access to all 4 endpoints',
      'No expiration',
      '10 req/min rate limit',
    ],
  },
  {
    tier: PLAN_TIERS.STARTER,
    name: 'Starter',
    price: '$29',
    period: '/month',
    features: [
      '500 requests/month',
      '$0.07/req overage',
      '30 req/min rate limit',
      'Email support',
    ],
  },
  {
    tier: PLAN_TIERS.PRO,
    name: 'Pro',
    price: '$79',
    period: '/month',
    popular: true,
    features: [
      '2,500 requests/month',
      '$0.05/req overage',
      '60 req/min rate limit',
      'Priority support',
    ],
  },
  {
    tier: PLAN_TIERS.BUSINESS,
    name: 'Business',
    price: '$199',
    period: '/month',
    features: [
      '7,000 requests/month',
      '$0.05/req overage',
      '120 req/min rate limit',
      'Priority support',
      'SLA guarantee',
    ],
  },
];

export const TIER_ORDER: string[] = [
  PLAN_TIERS.UNPAID,
  PLAN_TIERS.STARTER_PACK,
  PLAN_TIERS.STARTER,
  PLAN_TIERS.PRO,
  PLAN_TIERS.BUSINESS,
];

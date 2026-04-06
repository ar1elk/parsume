export const HOME_ENDPOINT = '/';
export const ROOT_PATH = '/';
export const LAYOUT_TYPE = 'layout' as const;
export const RECOVERY_TYPE = 'recovery';

export const SUPABASE_SCHEMA = 'parsume' as const;

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export const AUTH_ROUTES = {
  LOGIN: '/auth/login',
  SIGNUP: '/auth/signup',
  CALLBACK: '/auth/callback',
  FORGOT_PASSWORD: '/auth/forgot-password',
  RESET_PASSWORD: '/auth/reset-password',
} as const;

export const PROTECTED_ROUTES = {
  DASHBOARD: '/dashboard',
  BILLING: '/dashboard/billing',
} as const;

export const DOCS_ROUTE = '/docs';
export const PRIVACY_ROUTE = '/privacy';
export const TERMS_ROUTE = '/terms';
export const ACCESSIBILITY_ROUTE = '/accessibility';

export const SUPPORT_EMAIL = 'support@parsume.com';

export const API_KEY_PREFIX = 'parsume_';
export const MAX_API_KEYS_PER_USER = 5;

export const AUTH_ROUTES_PREFIX = '/auth/';

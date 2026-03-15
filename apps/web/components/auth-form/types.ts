import type { ActionResult } from '@/app/types/action-result';
import type { AuthDetails } from '@/app/types/auth-details';

export enum AuthType {
  LOGIN = 'Sign In',
  SIGNUP = 'Create Account',
}

export type AuthAction = (authDetails: AuthDetails) => Promise<ActionResult>;

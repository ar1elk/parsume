import {
  ACCOUNT_DISABLED,
  EMAIL_NOT_CONFIRMED,
  GENERIC_AUTH_ERROR,
  INVALID_CREDENTIALS,
  SESSION_EXPIRED,
} from '@/app/messages';

const INVALID_CREDENTIALS_CODE = 'invalid_credentials';
const SESSION_NOT_FOUND_CODE = 'session_not_found';
const SESSION_EXPIRED_CODE = 'session_expired';
const VALIDATION_FAILED_CODE = 'validation_failed';
const EMAIL_NOT_CONFIRMED_CODE = 'email_not_confirmed';
const USER_BANNED_CODE = 'user_banned';

const AUTH_ERROR_MAP: Record<string, string> = {
  [INVALID_CREDENTIALS_CODE]: INVALID_CREDENTIALS,
  [SESSION_NOT_FOUND_CODE]: SESSION_EXPIRED,
  [SESSION_EXPIRED_CODE]: SESSION_EXPIRED,
  [VALIDATION_FAILED_CODE]: INVALID_CREDENTIALS,
  [EMAIL_NOT_CONFIRMED_CODE]: EMAIL_NOT_CONFIRMED,
  [USER_BANNED_CODE]: ACCOUNT_DISABLED,
};

export function resolveAuthError(code: string | undefined): string {
  if (!code) return GENERIC_AUTH_ERROR;
  return AUTH_ERROR_MAP[code] ?? GENERIC_AUTH_ERROR;
}

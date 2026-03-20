import {
  GENERIC_AUTH_ERROR,
  INVALID_CREDENTIALS,
  SESSION_EXPIRED,
} from '@/app/messages';

const INVALID_CREDENTIALS_CODE = 'invalid_credentials';
const SESSION_NOT_FOUND_CODE = 'session_not_found';
const SESSION_EXPIRED_CODE = 'session_expired';

const AUTH_ERROR_MAP: Record<string, string> = {
  [INVALID_CREDENTIALS_CODE]: INVALID_CREDENTIALS,
  [SESSION_NOT_FOUND_CODE]: SESSION_EXPIRED,
  [SESSION_EXPIRED_CODE]: SESSION_EXPIRED,
};

export function resolveAuthError(code: string | undefined): string {
  if (!code) return GENERIC_AUTH_ERROR;
  return AUTH_ERROR_MAP[code] ?? GENERIC_AUTH_ERROR;
}

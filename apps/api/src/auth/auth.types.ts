import type { Request } from 'express';

export interface SupabaseUser {
  id: string;
  email?: string;
}

export type AuthMethod = 'jwt' | 'api_key';

export interface AuthenticatedRequest extends Request {
  user: SupabaseUser;
  authMethod?: AuthMethod;
  usageLogId?: string;
}

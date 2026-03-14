import type { Request } from 'express';

export interface SupabaseUser {
  id: string;
  email?: string;
}

export interface AuthenticatedRequest extends Request {
  user: SupabaseUser;
  usageLogId?: string;
}

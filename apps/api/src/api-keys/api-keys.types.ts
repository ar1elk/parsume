import type { Database } from 'src/types/database.types';

export type ApiKeyRow = Database['public']['Tables']['api_keys']['Row'];
export type ApiKeyInsert = Database['public']['Tables']['api_keys']['Insert'];

export interface GenerateKeyResponse {
  id: string;
  key: string;
  prefix: string;
  name: string;
  createdAt: string;
}

export interface ApiKeyListItem {
  id: string;
  prefix: string;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
  revoked: boolean;
}

export interface ValidatedApiKeyUser {
  id: string;
  email?: string;
}

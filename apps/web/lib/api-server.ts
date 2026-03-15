'use server';

import { createClient } from '@/lib/supabase/server';
import { API_URL } from '@/lib/constants';
import type { ActionResult } from '@/app/types/action-result';
import {
  SUCCESSFULLY_REVOKED_KEY,
  FAILED_TO_GENERATE_KEY,
  FAILED_TO_REVOKE_KEY,
} from '@/app/messages';

interface ApiError extends Error {
  statusCode: number;
}

async function getToken(): Promise<string> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw new Error('Not authenticated');
  }
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error('Not authenticated');
  }
  return session.access_token;
}

async function apiFetch<T>(
  path: string,
  token: string,
  options?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const error = new Error(body.message ?? 'Request failed');
    (error as ApiError).statusCode = res.status;
    throw error;
  }

  return res.json() as Promise<T>;
}

// ─── Types ──────────────────────────────────────────────

export interface ApiKeyResponse {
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

export interface UsageResponse {
  plan: string;
  requestsUsed: number;
  requestsLimit: number;
  isLifetime: boolean;
  periodStart: string | null;
  periodEnd: string | null;
  overageCount: number;
  overageCostPerRequest: number | null;
}

interface CheckoutResponse {
  url: string;
}

interface PortalResponse {
  url: string;
}

// ─── API Key Actions ────────────────────────────────────

export async function generateApiKey(
  name: string,
): Promise<ActionResult<ApiKeyResponse>> {
  try {
    const token = await getToken();
    const data = await apiFetch<ApiKeyResponse>('/api-keys', token, {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
    return { result: data };
  } catch (err) {
    const apiError = err as ApiError;
    if (apiError.statusCode === 409) {
      return { error: apiError.message };
    }
    return { error: FAILED_TO_GENERATE_KEY };
  }
}

export async function listApiKeys(): Promise<ApiKeyListItem[]> {
  const token = await getToken();
  return apiFetch<ApiKeyListItem[]>('/api-keys', token);
}

export async function revokeApiKey(id: string): Promise<ActionResult> {
  try {
    const token = await getToken();
    await apiFetch(`/api-keys/${id}`, token, { method: 'DELETE' });
    return { result: SUCCESSFULLY_REVOKED_KEY };
  } catch {
    return { error: FAILED_TO_REVOKE_KEY };
  }
}

// ─── Usage Actions ──────────────────────────────────────

export async function getUsage(): Promise<UsageResponse> {
  const token = await getToken();
  return apiFetch<UsageResponse>('/usage', token);
}

// ─── Billing Actions ────────────────────────────────────

export async function createCheckoutSession(planTier: string): Promise<string> {
  const token = await getToken();
  const { url } = await apiFetch<CheckoutResponse>('/billing/checkout', token, {
    method: 'POST',
    body: JSON.stringify({ planTier }),
  });
  return url;
}

export async function createPortalSession(): Promise<string> {
  const token = await getToken();
  const { url } = await apiFetch<PortalResponse>('/billing/portal', token, {
    method: 'POST',
  });
  return url;
}

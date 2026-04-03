'use server';

import { createClient } from '@/lib/supabase/server';
import { API_URL } from '@/lib/constants';
import type { ActionResult } from '@/app/types/action-result';
import {
  NOT_AUTHENTICATED,
  GENERIC_AUTH_ERROR,
  SUCCESSFULLY_REVOKED_KEY,
  SUCCESSFULLY_DELETED_ACCOUNT,
  SUCCESSFULLY_CANCELED_SUBSCRIPTION,
  SUCCESSFULLY_REQUESTED_DOWNGRADE,
  FAILED_TO_GENERATE_KEY,
  FAILED_TO_REVOKE_KEY,
  FAILED_TO_DELETE_ACCOUNT,
  FAILED_TO_TOP_UP_WALLET,
  FAILED_TO_CANCEL_SUBSCRIPTION,
  FAILED_TO_DOWNGRADE,
  INCORRECT_PASSWORD,
} from '@/app/messages';
import { StatusCodes } from 'http-status-codes';
import type {
  ApiKeyResponse,
  ApiKeyListItem,
  UsageResponse,
} from './api-server.types';

interface ApiError extends Error {
  statusCode: number;
}

async function getToken(): Promise<string> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw new Error(GENERIC_AUTH_ERROR);
  }

  if (!user) {
    throw new Error(NOT_AUTHENTICATED);
  }

  // getUser() validates the JWT server-side. We still need the access_token
  // to forward to the API. getSession() is acceptable here because we already
  // validated the user above — we only need the cached token string.
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error(NOT_AUTHENTICATED);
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

// ── API Key Actions ────────────────────────────────────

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
    if (apiError.statusCode === StatusCodes.CONFLICT) {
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

// ── Usage Actions ──────────────────────────────────────

export async function getUsage(): Promise<UsageResponse> {
  const token = await getToken();
  return apiFetch<UsageResponse>('/usage', token);
}

// ── Account Actions ───────────────────────────────────

export async function deleteAccount(password: string): Promise<ActionResult> {
  try {
    const token = await getToken();
    await apiFetch('/account', token, {
      method: 'DELETE',
      body: JSON.stringify({ password }),
    });
    return { result: SUCCESSFULLY_DELETED_ACCOUNT };
  } catch (err) {
    const apiError = err as ApiError;
    if (apiError.statusCode === StatusCodes.UNAUTHORIZED) {
      return { error: INCORRECT_PASSWORD };
    }
    return { error: FAILED_TO_DELETE_ACCOUNT };
  }
}

// ── Billing Actions ────────────────────────────────────

interface CheckoutResponse {
  url: string;
}

export async function createCheckoutSession(planTier: string): Promise<string> {
  const token = await getToken();
  const { url } = await apiFetch<CheckoutResponse>('/billing/checkout', token, {
    method: 'POST',
    body: JSON.stringify({ planTier }),
  });
  return url;
}

export async function cancelSubscription(): Promise<ActionResult> {
  try {
    const token = await getToken();
    await apiFetch('/billing/cancel', token, { method: 'POST' });
    return { result: SUCCESSFULLY_CANCELED_SUBSCRIPTION };
  } catch {
    return { error: FAILED_TO_CANCEL_SUBSCRIPTION };
  }
}

export async function requestDowngrade(
  targetTier: string,
): Promise<ActionResult> {
  try {
    const token = await getToken();
    await apiFetch('/billing/downgrade', token, {
      method: 'POST',
      body: JSON.stringify({ targetTier }),
    });
    return { result: SUCCESSFULLY_REQUESTED_DOWNGRADE };
  } catch {
    return { error: FAILED_TO_DOWNGRADE };
  }
}

export async function createWalletTopUpSession(
  requestCount: number,
): Promise<ActionResult<string>> {
  try {
    const token = await getToken();
    const { url } = await apiFetch<CheckoutResponse>(
      '/billing/wallet/top-up',
      token,
      {
        method: 'POST',
        body: JSON.stringify({ requestCount }),
      },
    );
    return { result: url };
  } catch {
    return { error: FAILED_TO_TOP_UP_WALLET };
  }
}

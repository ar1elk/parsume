'use server';

import {
  FAILED_TO_SIGN_UP,
  PASSWORDS_DO_NOT_MATCH,
  SUCCESSFULLY_RESET_PASSWORD,
  SUCCESSFULLY_SENT_RESET_LINK,
  SUCCESSFULLY_SIGNED_IN,
  SUCCESSFULLY_SIGNED_OUT,
  SUCCESSFULLY_SIGNED_UP,
} from '@/app/messages';
import { resolveAuthError } from '@/app/auth/consts';
import type { ActionResult } from '@/app/types/action-result';
import type {
  AuthDetails,
  ResetPasswordDetails,
} from '@/app/types/auth-details';
import { AUTH_ROUTES, LAYOUT_TYPE, ROOT_PATH } from '@/lib/constants';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';

export async function signIn(authDetails: AuthDetails): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(authDetails);

  if (error) {
    return { error: resolveAuthError(error.code) };
  }

  revalidatePath(ROOT_PATH, LAYOUT_TYPE);
  return { result: SUCCESSFULLY_SIGNED_IN };
}

export async function signUp(authDetails: AuthDetails): Promise<ActionResult> {
  const headersList = await headers();
  const origin = headersList.get('origin') ?? '';

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    ...authDetails,
    options: {
      emailRedirectTo: `${origin}${AUTH_ROUTES.CALLBACK}`,
    },
  });

  // Supabase auth errors (user exists, invalid email, etc.) are swallowed
  // to prevent email enumeration. Only surface non-auth errors (network, Supabase down).
  if (error && error.status && error.status >= 500) {
    return { error: FAILED_TO_SIGN_UP };
  }

  return { result: SUCCESSFULLY_SIGNED_UP };
}

export async function forgotPassword(email: string): Promise<ActionResult> {
  const headersList = await headers();
  const origin = headersList.get('origin') ?? '';

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}${AUTH_ROUTES.CALLBACK}?next=${AUTH_ROUTES.RESET_PASSWORD}`,
  });

  // Always return success to prevent email enumeration attacks
  return { result: SUCCESSFULLY_SENT_RESET_LINK };
}

export async function resetPassword(
  details: ResetPasswordDetails,
): Promise<ActionResult> {
  if (details.password !== details.confirmPassword) {
    return { error: PASSWORDS_DO_NOT_MATCH };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: details.password,
  });

  if (error) {
    return { error: resolveAuthError(error.code) };
  }

  return { result: SUCCESSFULLY_RESET_PASSWORD };
}

export async function signOut(): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    return { error: resolveAuthError(error.code) };
  }

  revalidatePath(ROOT_PATH, LAYOUT_TYPE);
  return { result: SUCCESSFULLY_SIGNED_OUT };
}

'use client';

import AuthForm from '@/components/auth-form/auth-form';
import { AuthType } from '@/components/auth-form/types';
import type { ActionResult } from '@/app/types/action-result';
import type { AuthDetails } from '@/app/types/auth-details';
import { signIn } from '../actions';

export default function LoginPage() {
  async function handleSubmit(authDetails: AuthDetails): Promise<ActionResult> {
    return await signIn(authDetails);
  }

  return <AuthForm authType={AuthType.LOGIN} handleSubmit={handleSubmit} />;
}

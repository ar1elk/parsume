'use client';

import AuthForm from '@/components/auth-form/auth-form';
import { AuthType } from '@/components/auth-form/types';
import type { ActionResult } from '@/app/types/action-result';
import type { AuthDetails } from '@/app/types/auth-details';
import { signUp } from '../actions';

export default function SignupPage() {
  async function handleSubmit(authDetails: AuthDetails): Promise<ActionResult> {
    return await signUp(authDetails);
  }

  return <AuthForm authType={AuthType.SIGNUP} handleSubmit={handleSubmit} />;
}

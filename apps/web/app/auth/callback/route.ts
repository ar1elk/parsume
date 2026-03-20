import { createClient } from '@/lib/supabase/server';
import { AUTH_ROUTES, PROTECTED_ROUTES, RECOVERY_TYPE } from '@/lib/constants';
import { type EmailOtpType } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';
import { type NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const next = searchParams.get('next') ?? PROTECTED_ROUTES.DASHBOARD;

  const supabase = await createClient();

  // PKCE flow: exchange code for session (email confirmation, magic link)
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      redirect(next);
    }
  }

  // OTP flow: verify token hash (password reset, email change)
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });

    if (!error) {
      if (type === RECOVERY_TYPE) {
        redirect(AUTH_ROUTES.RESET_PASSWORD);
      }
      redirect(next);
    }
  }

  redirect(AUTH_ROUTES.LOGIN);
}

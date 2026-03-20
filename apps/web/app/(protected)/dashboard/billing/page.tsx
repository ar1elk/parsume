import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getUsage } from '@/lib/api-server';
import { AUTH_ROUTES } from '@/lib/constants';
import { getFlash } from '@/lib/flash';
import { CHECKOUT_SUCCESS_PARAM } from '../consts';
import BillingContent from './_components/billing-content';

interface BillingPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function BillingPage({ searchParams }: BillingPageProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(AUTH_ROUTES.LOGIN);
  }

  const [usage, params, flash] = await Promise.all([
    getUsage(),
    searchParams,
    getFlash(),
  ]);

  const checkoutSuccess = params.checkout === CHECKOUT_SUCCESS_PARAM;

  return (
    <BillingContent
      usage={usage}
      checkoutSuccess={checkoutSuccess}
      flash={flash}
    />
  );
}

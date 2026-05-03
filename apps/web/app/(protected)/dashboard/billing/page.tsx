import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getUsage } from '@/lib/api-server';
import { AUTH_ROUTES } from '@/lib/constants';
import { getFlash } from '@/lib/flash';
import BillingContent from './_components/billing-content';

export default async function BillingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(AUTH_ROUTES.LOGIN);
  }

  const [usage, flash] = await Promise.all([getUsage(), getFlash()]);

  return <BillingContent usage={usage} flash={flash} />;
}

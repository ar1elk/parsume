import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { listApiKeys, getUsage } from '@/lib/api-server';
import { getFlash } from '@/lib/flash';
import { AUTH_ROUTES } from '@/lib/constants';
import { PLAN_TIERS } from '@/lib/plans';
import FlashToast from '@/components/flash-toast';
import DashboardHeader from './_components/dashboard-header';
import UsageCard from './_components/usage-card';
import ApiKeyList from './_components/api-key-list';
import UnpaidCta from './_components/unpaid-cta';
import PostCheckoutHandler from './_components/post-checkout-handler';

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(AUTH_ROUTES.LOGIN);
  }

  const flash = await getFlash();

  const [usage, keys] = await Promise.all([getUsage(), listApiKeys()]);

  const isUnpaid = usage.plan === PLAN_TIERS.UNPAID;

  return (
    <div className="container mx-auto max-w-4xl px-4 py-12">
      <FlashToast flash={flash} />
      <PostCheckoutHandler currentPlan={usage.plan} />
      <DashboardHeader email={user.email ?? ''} />
      {isUnpaid ? (
        <UnpaidCta />
      ) : (
        <>
          <UsageCard userId={user.id} usage={usage} />
          <ApiKeyList initialKeys={keys} />
        </>
      )}
    </div>
  );
}

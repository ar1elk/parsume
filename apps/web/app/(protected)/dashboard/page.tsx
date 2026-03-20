import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { listApiKeys, getUsage } from '@/lib/api-server';
import type { ApiKeyListItem, UsageResponse } from '@/lib/api-server.types';
import { getFlash } from '@/lib/flash';
import { AUTH_ROUTES } from '@/lib/constants';
import { PLAN_TIERS } from '@/lib/plans';
import FlashToast from '@/components/flash-toast';
import DashboardHeader from './_components/dashboard-header';
import UsageCard from './_components/usage-card';
import ApiKeyList from './_components/api-key-list';
import UnpaidCta from './_components/unpaid-cta';

const DEFAULT_USAGE: UsageResponse = {
  plan: 'unpaid',
  requestsUsed: 0,
  requestsLimit: 0,
  isStarterPack: false,
  periodStart: null,
  periodEnd: null,
  overageCount: 0,
  overageCostPerRequest: null,
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(AUTH_ROUTES.LOGIN);
  }

  const flash = await getFlash();

  let usage: UsageResponse = DEFAULT_USAGE;
  let keys: ApiKeyListItem[] = [];

  try {
    [usage, keys] = await Promise.all([getUsage(), listApiKeys()]);
  } catch {
    // API unavailable — render with defaults
  }

  // 'free' is the legacy tier name before the pricing overhaul migration
  const isUnpaid = usage.plan === PLAN_TIERS.UNPAID || usage.plan === 'free';

  return (
    <div className="container mx-auto max-w-4xl px-4 py-12">
      <FlashToast flash={flash} />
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

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { listApiKeys, getUsage } from '@/lib/api-server';
import type { ApiKeyListItem, UsageResponse } from '@/lib/api-server.types';
import { getFlash } from '@/lib/flash';
import { AUTH_ROUTES } from '@/lib/constants';
import FlashToast from '@/components/flash-toast';
import DashboardHeader from './_components/dashboard-header';
import UsageCard from './_components/usage-card';
import ApiKeyList from './_components/api-key-list';

const DEFAULT_USAGE: UsageResponse = {
  plan: 'starter',
  requestsUsed: 0,
  requestsLimit: 50,
  isStarterPack: true,
  periodStart: null,
  periodEnd: null,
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

  return (
    <div className="container mx-auto max-w-4xl px-4 py-12">
      <FlashToast flash={flash} />
      <DashboardHeader email={user.email ?? ''} />
      <UsageCard usage={usage} />
      <ApiKeyList initialKeys={keys} />
    </div>
  );
}

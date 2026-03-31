'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { PROTECTED_ROUTES } from '@/lib/constants';
import {
  USAGE_FULL_PERCENT,
  PLAN_DISPLAY_NAMES,
  SUBSCRIPTION_TIERS,
} from '../consts';
import { useUsageRealtime } from '@/hooks/use-usage-realtime';
import type { UsageResponse } from '@/lib/api-server.types';
import TopUpWalletDialog from './top-up-wallet-dialog';

interface UsageCardProps {
  userId: string;
  usage: UsageResponse;
}

export default function UsageCard({ userId, usage }: UsageCardProps) {
  const { requestsUsed } = useUsageRealtime({
    userId,
    initialRequestsUsed: usage.requestsUsed,
  });

  const usagePercent =
    usage.requestsLimit > 0
      ? Math.min(
          (requestsUsed / usage.requestsLimit) * USAGE_FULL_PERCENT,
          USAGE_FULL_PERCENT,
        )
      : 0;

  const isSubscription = SUBSCRIPTION_TIERS.has(usage.plan);
  const overageCount = Math.max(requestsUsed - usage.requestsLimit, 0);

  // Derive live wallet balance from realtime usage count.
  // SSR provides the initial balance; we subtract new overage deductions.
  const newOverageRequests = Math.max(overageCount - usage.overageCount, 0);
  const walletDeducted =
    newOverageRequests * (usage.overageCostPerRequest ?? 0);
  const liveWalletBalance = Math.max(usage.walletBalance - walletDeducted, 0);

  return (
    <Card className="mb-6">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-lg">Usage</CardTitle>
            <CardDescription>
              {PLAN_DISPLAY_NAMES[usage.plan] ?? usage.plan} plan
              {usage.isStarterPack ? ' (total)' : ' (this month)'}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Badge variant={isSubscription ? 'default' : 'secondary'}>
              {PLAN_DISPLAY_NAMES[usage.plan] ?? usage.plan}
            </Badge>
            {isSubscription ? (
              <Button size="sm" variant="outline" asChild>
                <Link href={PROTECTED_ROUTES.BILLING}>Manage Billing</Link>
              </Button>
            ) : (
              <Button size="sm" asChild>
                <Link href={PROTECTED_ROUTES.BILLING}>Upgrade</Link>
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>
              {requestsUsed} / {usage.requestsLimit} requests
            </span>
            <span className="text-muted-foreground">
              {Math.floor(usagePercent)}%
            </span>
          </div>
          <Progress
            value={usagePercent}
            aria-label={`API usage: ${requestsUsed} of ${usage.requestsLimit} requests`}
          />
          {isSubscription && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">
                  Wallet balance: ${liveWalletBalance.toFixed(2)}
                  {usage.overageCostPerRequest &&
                    ` ($${usage.overageCostPerRequest}/overage request)`}
                </p>
                {usage.overageCostPerRequest && (
                  <TopUpWalletDialog
                    overageCostPerRequest={usage.overageCostPerRequest}
                  />
                )}
              </div>
              {overageCount > 0 && usage.overageCostPerRequest && (
                <p className="text-xs text-muted-foreground">
                  {overageCount} overage requests — $
                  {(overageCount * usage.overageCostPerRequest).toFixed(2)}{' '}
                  deducted
                </p>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

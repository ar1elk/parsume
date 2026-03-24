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
import { PLANS, PLAN_TIERS } from '@/lib/plans';
import { USAGE_FULL_PERCENT } from '../consts';
import { useUsageRealtime } from '@/hooks/use-usage-realtime';
import type { UsageResponse } from '@/lib/api-server.types';

const PLAN_DISPLAY_NAMES: Record<string, string> = Object.fromEntries(
  PLANS.map((plan) => [plan.tier, plan.name]),
);

const SUBSCRIPTION_TIERS: Set<string> = new Set([
  PLAN_TIERS.STARTER,
  PLAN_TIERS.PRO,
  PLAN_TIERS.BUSINESS,
]);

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
          {isSubscription &&
            overageCount > 0 &&
            usage.overageCostPerRequest && (
              <p className="text-xs text-muted-foreground">
                {overageCount} overage requests at $
                {usage.overageCostPerRequest}/req — $
                {(overageCount * usage.overageCostPerRequest).toFixed(2)} total
              </p>
            )}
        </div>
      </CardContent>
    </Card>
  );
}

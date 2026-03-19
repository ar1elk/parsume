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
import type { UsageResponse } from '@/lib/api-server.types';

const PLAN_DISPLAY_NAMES: Record<string, string> = Object.fromEntries(
  PLANS.map((plan) => [plan.tier, plan.name]),
);

interface UsageCardProps {
  usage: UsageResponse;
}

export default function UsageCard({ usage }: UsageCardProps) {
  const usagePercent = Math.min(
    (usage.requestsUsed / usage.requestsLimit) * USAGE_FULL_PERCENT,
    USAGE_FULL_PERCENT,
  );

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
            <Badge
              variant={usage.plan === PLAN_TIERS.FREE ? 'secondary' : 'default'}
            >
              {PLAN_DISPLAY_NAMES[usage.plan] ?? usage.plan}
            </Badge>
            {usage.plan === PLAN_TIERS.FREE ? (
              <Button size="sm" asChild>
                <Link href={PROTECTED_ROUTES.BILLING}>Upgrade</Link>
              </Button>
            ) : (
              <Button size="sm" variant="outline" asChild>
                <Link href={PROTECTED_ROUTES.BILLING}>Manage Billing</Link>
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>
              {usage.requestsUsed} / {usage.requestsLimit} requests
            </span>
            <span className="text-muted-foreground">
              {Math.round(usagePercent)}%
            </span>
          </div>
          <Progress
            value={usagePercent}
            aria-label={`API usage: ${usage.requestsUsed} of ${usage.requestsLimit} requests`}
          />
        </div>
      </CardContent>
    </Card>
  );
}

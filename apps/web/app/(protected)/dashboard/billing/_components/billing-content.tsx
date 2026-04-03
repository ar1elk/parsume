'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { PROTECTED_ROUTES } from '@/lib/constants';
import { PLANS, PLAN_TIERS, TIER_ORDER } from '@/lib/plans';
import type { UsageResponse } from '@/lib/api-server.types';
import type { FlashMessage } from '@/lib/flash';
import { createCheckoutSession, requestDowngrade } from '@/lib/api-server';
import {
  CHECKOUT_REDIRECT_MESSAGE,
  PLAN_UPGRADED_MESSAGE,
  FAILED_TO_START_CHECKOUT,
  FAILED_TO_DOWNGRADE,
  DOWNGRADE_REQUESTED_WITH_TIER,
} from '@/app/messages';
import { PLAN_DISPLAY_NAMES, SUBSCRIPTION_TIERS } from '../../consts';
import CancelSubscriptionDialog from './cancel-subscription-dialog';
import PlanCard from './plan-card';

interface BillingContentProps {
  usage: UsageResponse;
  checkoutSuccess: boolean;
  flash: FlashMessage | null;
}

export default function BillingContent({
  usage,
  checkoutSuccess,
  flash,
}: BillingContentProps) {
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  const [downgradeLoading, setDowngradeLoading] = useState<string | null>(null);

  const currentPlan = usage.plan;
  const isSubscription = SUBSCRIPTION_TIERS.has(currentPlan);
  const isActive = usage.subscriptionStatus === 'active';
  const isPendingDowngrade = usage.subscriptionStatus === 'pending_downgrade';

  useEffect(() => {
    if (checkoutSuccess) {
      toast.success(PLAN_UPGRADED_MESSAGE);
    }
    if (flash) {
      const handler =
        flash.type === 'error'
          ? toast.error
          : flash.type === 'success'
            ? toast.success
            : toast.info;
      handler(flash.message);
    }
  }, [checkoutSuccess, flash]);

  async function handleCheckout(planTier: string) {
    setCheckoutLoading(planTier);
    try {
      const url = await createCheckoutSession(planTier);
      toast.info(CHECKOUT_REDIRECT_MESSAGE);
      window.location.assign(url);
    } catch {
      toast.error(FAILED_TO_START_CHECKOUT);
      setCheckoutLoading(null);
    }
  }

  async function handleDowngrade(targetTier: string) {
    setDowngradeLoading(targetTier);
    const { error } = await requestDowngrade(targetTier);
    if (error) {
      toast.error(FAILED_TO_DOWNGRADE);
    } else {
      toast.success(
        DOWNGRADE_REQUESTED_WITH_TIER(
          PLAN_DISPLAY_NAMES[targetTier] ?? targetTier,
        ),
      );
    }
    setDowngradeLoading(null);
  }

  return (
    <div className="container mx-auto max-w-5xl px-4 py-12">
      <div className="mb-8">
        <Link
          href={PROTECTED_ROUTES.DASHBOARD}
          className="mb-4 inline-flex min-h-[44px] items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Back to Dashboard
        </Link>
        <h1 className="text-2xl font-bold">Billing & Plans</h1>
        <p className="text-sm text-muted-foreground">
          Manage your subscription and billing
        </p>
      </div>

      {isSubscription && (
        <Card className="mb-8">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">Subscription</CardTitle>
                <CardDescription>
                  {PLAN_DISPLAY_NAMES[currentPlan] ?? currentPlan} plan
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                {isActive && <Badge variant="default">Active</Badge>}
                {isPendingDowngrade && (
                  <Badge variant="secondary">
                    Downgrading to{' '}
                    {PLAN_DISPLAY_NAMES[usage.pendingPlanTier ?? ''] ??
                      usage.pendingPlanTier}
                  </Badge>
                )}
                {usage.subscriptionStatus === 'canceled' && (
                  <Badge variant="destructive">Canceled</Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              {usage.periodEnd && (
                <span>
                  {isActive ? 'Next billing date: ' : 'Access until: '}
                  {new Date(usage.periodEnd).toLocaleDateString()}
                </span>
              )}
            </div>
            {(isActive || isPendingDowngrade) && (
              <CancelSubscriptionDialog periodEnd={usage.periodEnd} />
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((plan) => {
          const isCurrent = plan.tier === currentPlan;
          const currentIndex = TIER_ORDER.indexOf(currentPlan);
          const planIndex = TIER_ORDER.indexOf(plan.tier);
          const isStarterPackForSubscriber =
            plan.tier === PLAN_TIERS.STARTER_PACK && currentIndex > planIndex;
          const isUpgrade =
            !isCurrent &&
            planIndex > currentIndex &&
            !isStarterPackForSubscriber;
          const isDowngrade =
            !isCurrent &&
            planIndex < currentIndex &&
            !isStarterPackForSubscriber;
          const isPending = usage.pendingPlanTier === plan.tier;

          return (
            <PlanCard
              key={plan.tier}
              name={plan.name}
              price={plan.price}
              period={plan.period}
              features={plan.features}
              popular={plan.popular}
              isCurrent={isCurrent}
              isUpgrade={isUpgrade}
              isDowngrade={isDowngrade}
              isPending={isPending}
              checkoutLoading={checkoutLoading === plan.tier}
              downgradeLoading={downgradeLoading === plan.tier}
              onCheckout={() => handleCheckout(plan.tier)}
              onDowngrade={() => handleDowngrade(plan.tier)}
            />
          );
        })}
      </div>
    </div>
  );
}

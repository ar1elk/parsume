'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { PROTECTED_ROUTES } from '@/lib/constants';
import { PLANS, PLAN_TIERS, TIER_ORDER } from '@/lib/plans';
import type { UsageResponse } from '@/lib/api-server.types';
import type { FlashMessage } from '@/lib/flash';
import { createCheckoutSession, createPortalSession } from '@/lib/api-server';
import {
  CHECKOUT_REDIRECT_MESSAGE,
  PORTAL_REDIRECT_MESSAGE,
  PLAN_UPGRADED_MESSAGE,
  FAILED_TO_START_CHECKOUT,
  FAILED_TO_OPEN_PORTAL,
} from '@/app/messages';
import PlanCard from './plan-card';
import UpgradeConfirmDialog from './upgrade-confirm-dialog';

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
  const [portalLoading, setPortalLoading] = useState<string | null>(null);
  const [confirmTier, setConfirmTier] = useState<string | null>(null);

  const currentPlan = usage.plan;
  const isCurrentlySubscriber =
    currentPlan === PLAN_TIERS.STARTER ||
    currentPlan === PLAN_TIERS.PRO ||
    currentPlan === PLAN_TIERS.BUSINESS;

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
    // Active subscribers changing tier go through a confirmation dialog
    // since Polar's API does the change silently. With prorationBehavior
    // 'prorate' nothing is charged today — the prorated price difference
    // rolls into the next renewal invoice.
    const isSubscriptionTier =
      planTier === PLAN_TIERS.STARTER ||
      planTier === PLAN_TIERS.PRO ||
      planTier === PLAN_TIERS.BUSINESS;
    if (isCurrentlySubscriber && isSubscriptionTier) {
      setConfirmTier(planTier);
      return;
    }
    await runCheckout(planTier);
  }

  async function runCheckout(planTier: string) {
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

  async function handlePortal(source: string) {
    setPortalLoading(source);
    try {
      const url = await createPortalSession();
      toast.info(PORTAL_REDIRECT_MESSAGE);
      window.location.assign(url);
    } catch {
      toast.error(FAILED_TO_OPEN_PORTAL);
      setPortalLoading(null);
    }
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

      {currentPlan !== PLAN_TIERS.UNPAID &&
        currentPlan !== PLAN_TIERS.STARTER_PACK && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="text-lg">Manage Subscription</CardTitle>
              <CardDescription>
                Update payment method, view invoices, or cancel your
                subscription.
              </CardDescription>
            </CardHeader>
            <CardFooter>
              <Button
                onClick={() => handlePortal('manage')}
                disabled={portalLoading === 'manage'}
              >
                {portalLoading === 'manage' ? (
                  <Spinner />
                ) : (
                  <>
                    <ExternalLink aria-hidden="true" className="mr-1 h-4 w-4" />
                    Open Billing Portal
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>
        )}

      <UpgradeConfirmDialog
        open={confirmTier !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmTier(null);
        }}
        fromName={
          PLANS.find((p) => p.tier === currentPlan)?.name ?? currentPlan
        }
        toName={PLANS.find((p) => p.tier === confirmTier)?.name ?? ''}
        toPrice={PLANS.find((p) => p.tier === confirmTier)?.price ?? ''}
        loading={checkoutLoading === confirmTier}
        onConfirm={() => {
          if (confirmTier) {
            const tier = confirmTier;
            setConfirmTier(null);
            void runCheckout(tier);
          }
        }}
      />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((plan) => {
          const isCurrent = plan.tier === currentPlan;
          const currentIndex = TIER_ORDER.indexOf(currentPlan);
          const planIndex = TIER_ORDER.indexOf(plan.tier);
          // Starter pack is a one-time purchase — never a downgrade target for subscription users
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
              checkoutLoading={checkoutLoading === plan.tier}
              portalLoading={portalLoading === plan.tier}
              onCheckout={() => handleCheckout(plan.tier)}
              onPortal={() => handlePortal(plan.tier)}
            />
          );
        })}
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import ScrollReveal from './scroll-reveal';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { createCheckoutSession, createPortalSession } from '@/lib/api-server';
import type { User } from '@supabase/supabase-js';
import {
  CHECKOUT_REDIRECT_MESSAGE,
  PORTAL_REDIRECT_MESSAGE,
  FAILED_TO_START_CHECKOUT,
  FAILED_TO_OPEN_PORTAL,
} from '@/app/messages';
import { AUTH_ROUTES, SUPPORT_EMAIL } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { PLANS, PLAN_TIERS, TIER_ORDER } from '@/lib/plans';
import UpgradeConfirmDialog from '@/components/upgrade-confirm-dialog';

const SUBSCRIPTION_TIERS: ReadonlySet<string> = new Set([
  PLAN_TIERS.STARTER,
  PLAN_TIERS.PRO,
  PLAN_TIERS.BUSINESS,
]);

const PLAN_DESCRIPTIONS: Record<string, string> = {
  [PLAN_TIERS.STARTER_PACK]: 'Try the API risk-free',
  [PLAN_TIERS.STARTER]: 'For small teams and startups',
  [PLAN_TIERS.PRO]: 'For growing businesses',
  [PLAN_TIERS.BUSINESS]: 'For high-volume applications',
};

interface PricingProps {
  user: User | null;
  currentPlanTier?: string;
}

export default function Pricing({ user, currentPlanTier }: PricingProps) {
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  const [portalLoading, setPortalLoading] = useState<string | null>(null);
  const [confirmTier, setConfirmTier] = useState<string | null>(null);

  const currentIndex = currentPlanTier
    ? TIER_ORDER.indexOf(currentPlanTier)
    : -1;

  const isCurrentlySubscriber =
    !!currentPlanTier && SUBSCRIPTION_TIERS.has(currentPlanTier);

  async function handlePlanClick(tier: string) {
    const planIndex = TIER_ORDER.indexOf(tier);
    const isUpgrade = planIndex > currentIndex;
    const isDowngrade = planIndex < currentIndex;

    // Mirrors the billing page: subscriber upgrades go through the
    // confirm dialog → API checkout (subscriptions.update with immediate
    // proration). Subscriber downgrades open the Polar customer portal,
    // where the user picks the lower tier with Polar's own UI.
    if (isCurrentlySubscriber && SUBSCRIPTION_TIERS.has(tier)) {
      if (isUpgrade) {
        setConfirmTier(tier);
        return;
      }
      if (isDowngrade) {
        await openPortal(tier);
        return;
      }
    }

    await runCheckout(tier);
  }

  async function runCheckout(tier: string) {
    setCheckoutLoading(tier);
    try {
      const url = await createCheckoutSession(tier);
      toast.info(CHECKOUT_REDIRECT_MESSAGE);
      window.location.assign(url);
    } catch {
      toast.error(FAILED_TO_START_CHECKOUT);
      setCheckoutLoading(null);
    }
  }

  async function openPortal(tier: string) {
    setPortalLoading(tier);
    try {
      const url = await createPortalSession();
      toast.info(PORTAL_REDIRECT_MESSAGE);
      window.location.assign(url);
    } catch {
      toast.error(FAILED_TO_OPEN_PORTAL);
      setPortalLoading(null);
    }
  }

  function isStarterPackForSubscriber(planTier: string): boolean {
    return (
      planTier === PLAN_TIERS.STARTER_PACK &&
      currentIndex > TIER_ORDER.indexOf(planTier)
    );
  }

  function getButtonLabel(planTier: string): string {
    if (!user)
      return planTier === PLAN_TIERS.STARTER_PACK
        ? 'Buy Starter Pack'
        : 'Subscribe';

    const planIndex = TIER_ORDER.indexOf(planTier);
    if (planTier === currentPlanTier) return 'Current Plan';
    if (isStarterPackForSubscriber(planTier)) return 'Starter Pack';
    if (planIndex > currentIndex) return 'Upgrade';
    return 'Downgrade';
  }

  function isDisabled(planTier: string): boolean {
    if (!user) return false;
    return (
      planTier === currentPlanTier ||
      isStarterPackForSubscriber(planTier) ||
      checkoutLoading === planTier ||
      portalLoading === planTier
    );
  }

  return (
    <section
      id="pricing"
      className="border-y border-border bg-secondary/30 py-24 md:py-32"
    >
      <div className="container mx-auto px-4">
        <ScrollReveal>
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
              Simple, transparent pricing
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Start for $5, scale as you grow
            </p>
          </div>
        </ScrollReveal>

        <UpgradeConfirmDialog
          open={confirmTier !== null}
          onOpenChange={(open) => {
            if (!open) setConfirmTier(null);
          }}
          fromName={
            PLANS.find((p) => p.tier === currentPlanTier)?.name ??
            currentPlanTier ??
            ''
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

        <div className="mx-auto mt-16 grid max-w-6xl gap-6 md:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((plan) => {
            const isCurrent = user && plan.tier === currentPlanTier;

            return (
              <Card
                key={plan.name}
                className={cn(
                  'relative flex flex-col',
                  plan.popular
                    ? 'border-primary bg-card shadow-lg shadow-primary/10'
                    : 'border-border bg-card',
                )}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
                      Most Popular
                    </span>
                  </div>
                )}

                <CardHeader className="text-center">
                  <CardTitle className="text-xl">{plan.name}</CardTitle>
                  <CardDescription>
                    {PLAN_DESCRIPTIONS[plan.tier]}
                  </CardDescription>
                  <div className="mt-4">
                    <span className="text-4xl font-bold">{plan.price}</span>
                    <span className="text-muted-foreground">{plan.period}</span>
                  </div>
                </CardHeader>

                <CardContent className="flex-1">
                  <ul className="space-y-3">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-3">
                        <Check
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 text-primary"
                        />
                        <span className="text-sm text-muted-foreground">
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>

                <CardFooter>
                  {user ? (
                    <Button
                      className="w-full"
                      variant={
                        isCurrent
                          ? 'outline'
                          : plan.popular
                            ? 'default'
                            : 'outline'
                      }
                      onClick={() => handlePlanClick(plan.tier)}
                      disabled={isDisabled(plan.tier)}
                    >
                      {checkoutLoading === plan.tier ||
                      portalLoading === plan.tier ? (
                        <Spinner />
                      ) : (
                        getButtonLabel(plan.tier)
                      )}
                    </Button>
                  ) : (
                    <Button
                      className="w-full"
                      variant={plan.popular ? 'default' : 'outline'}
                      asChild
                    >
                      <Link href={AUTH_ROUTES.SIGNUP}>
                        {getButtonLabel(plan.tier)}
                      </Link>
                    </Button>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>

        <p className="mt-12 text-center text-sm text-muted-foreground">
          Need custom limits or SLA terms?{' '}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="text-primary hover:underline"
          >
            Contact us
          </a>
          .
        </p>
      </div>
    </section>
  );
}

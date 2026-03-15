'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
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
import { createCheckoutSession } from '@/lib/api-server';
import type { User } from '@supabase/supabase-js';
import {
  CHECKOUT_REDIRECT_MESSAGE,
  FAILED_TO_START_CHECKOUT,
} from '@/app/messages';
import { AUTH_ROUTES, PROTECTED_ROUTES, SUPPORT_EMAIL } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { PLANS, PLAN_TIERS } from '@/lib/plans';

const PLAN_DESCRIPTIONS: Record<string, string> = {
  [PLAN_TIERS.FREE]: 'Perfect for testing and evaluation',
  [PLAN_TIERS.BASIC]: 'For small teams and startups',
  [PLAN_TIERS.PRO]: 'For growing businesses',
  [PLAN_TIERS.ENTERPRISE]: 'For high-volume applications',
};

const PLAN_CTAS: Record<string, string> = {
  [PLAN_TIERS.FREE]: 'Start Free Trial',
  [PLAN_TIERS.BASIC]: 'Get Started',
  [PLAN_TIERS.PRO]: 'Get Started',
  [PLAN_TIERS.ENTERPRISE]: 'Get Started',
};

interface PricingProps {
  user: User | null;
}

export default function Pricing({ user }: PricingProps) {
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);

  async function handlePlanClick(tier: string) {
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

  return (
    <section
      id="pricing"
      className="border-y border-border bg-secondary/30 py-24 md:py-32"
    >
      <div className="container mx-auto px-4">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            Simple, transparent pricing
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Start free, scale as you grow
          </p>
        </div>

        <div className="mx-auto mt-16 grid max-w-6xl gap-6 md:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((plan) => (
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
                {plan.tier === PLAN_TIERS.FREE ? (
                  <Button className="w-full" variant="outline" asChild>
                    <Link
                      href={
                        user ? PROTECTED_ROUTES.DASHBOARD : AUTH_ROUTES.SIGNUP
                      }
                    >
                      {user ? 'Go to Dashboard' : PLAN_CTAS[plan.tier]}
                    </Link>
                  </Button>
                ) : user ? (
                  <Button
                    className="w-full"
                    variant={plan.popular ? 'default' : 'outline'}
                    onClick={() => handlePlanClick(plan.tier)}
                    disabled={checkoutLoading === plan.tier}
                  >
                    {checkoutLoading === plan.tier ? (
                      <Spinner />
                    ) : (
                      PLAN_CTAS[plan.tier]
                    )}
                  </Button>
                ) : (
                  <Button
                    className="w-full"
                    variant={plan.popular ? 'default' : 'outline'}
                    asChild
                  >
                    <Link href={AUTH_ROUTES.SIGNUP}>
                      {PLAN_CTAS[plan.tier]}
                    </Link>
                  </Button>
                )}
              </CardFooter>
            </Card>
          ))}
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

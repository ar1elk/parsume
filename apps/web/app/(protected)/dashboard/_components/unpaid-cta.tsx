'use client';

import { useState } from 'react';
import { Check, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { createCheckoutSession } from '@/lib/api-server';
import { PLAN_TIERS } from '@/lib/plans';
import {
  CHECKOUT_REDIRECT_MESSAGE,
  FAILED_TO_START_CHECKOUT,
} from '@/app/messages';

export default function UnpaidCta() {
  const [loading, setLoading] = useState(false);

  async function handlePurchase() {
    setLoading(true);
    try {
      const url = await createCheckoutSession(PLAN_TIERS.STARTER_PACK);
      toast.info(CHECKOUT_REDIRECT_MESSAGE);
      window.location.assign(url);
    } catch {
      toast.error(FAILED_TO_START_CHECKOUT);
      setLoading(false);
    }
  }

  return (
    <Card className="mb-6">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">Get Your API Key</CardTitle>
        <CardDescription className="text-base">
          Purchase the Starter Pack to generate your API key and start making
          requests.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        <div className="text-center">
          <span className="text-5xl font-bold">$5</span>
          <span className="ml-2 text-muted-foreground">one-time</span>
        </div>
        <ul className="text-sm text-muted-foreground space-y-2">
          <li className="flex items-center gap-2">
            <Check
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-primary"
            />
            50 API requests
          </li>
          <li className="flex items-center gap-2">
            <Check
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-primary"
            />
            Access to all 4 endpoints
          </li>
          <li className="flex items-center gap-2">
            <Check
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-primary"
            />
            No expiration
          </li>
        </ul>
        <Button
          size="lg"
          className="mt-2 gap-2 px-8"
          onClick={handlePurchase}
          disabled={loading}
        >
          {loading ? (
            <Spinner />
          ) : (
            <>
              <Zap aria-hidden="true" className="h-4 w-4" />
              Buy Starter Pack
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}

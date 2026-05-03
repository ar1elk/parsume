'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { PROTECTED_ROUTES } from '@/lib/constants';
import { PLANS } from '@/lib/plans';
import { planUpdatedMessage } from '@/app/messages';

interface PostCheckoutHandlerProps {
  currentPlan: string;
}

const POLL_INTERVAL_MS = 2000;
const MAX_POLL_ATTEMPTS = 10; // 20s total — covers webhook delivery jitter

/**
 * Bridges the gap between Polar's success redirect and the webhook landing.
 * The success URL Polar redirects to carries `?checkout=success&target=<tier>`
 * — we poll (via router.refresh) until the dashboard's currentPlan matches
 * the target, then show the upgrade toast and strip the query params.
 *
 * Reads window.location.search directly rather than `useSearchParams` to
 * avoid the Suspense-boundary requirement Next.js imposes on the latter.
 */
export default function PostCheckoutHandler({
  currentPlan,
}: PostCheckoutHandlerProps) {
  const router = useRouter();
  const attemptsRef = useRef(0);
  const toastShownRef = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('checkout') !== 'success') return;
    const target = params.get('target');
    if (!target) return; // No target — nothing to poll for.

    if (currentPlan === target) {
      if (!toastShownRef.current) {
        toastShownRef.current = true;
        const tierName = PLANS.find((p) => p.tier === target)?.name ?? target;
        // Defer the toast so router.refresh's React-induced re-render
        // finishes first — otherwise sonner can drop it.
        setTimeout(() => {
          toast.success(planUpdatedMessage(tierName));
        }, 50);
        setTimeout(() => {
          window.history.replaceState(null, '', PROTECTED_ROUTES.DASHBOARD);
        }, 600);
      }
      return;
    }

    if (attemptsRef.current >= MAX_POLL_ATTEMPTS) return;

    const timeout = setTimeout(() => {
      attemptsRef.current += 1;
      router.refresh();
    }, POLL_INTERVAL_MS);

    return () => clearTimeout(timeout);
  }, [currentPlan, router]);

  return null;
}

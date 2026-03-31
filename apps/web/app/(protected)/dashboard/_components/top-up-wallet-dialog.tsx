'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { createWalletTopUpSession } from '@/lib/api-server';
import {
  TOP_UP_REDIRECT_MESSAGE,
  FAILED_TO_TOP_UP_WALLET,
} from '@/app/messages';
import { TOP_UP_FORM_ID } from '../consts';
import TopUpWalletForm from './top-up-wallet-form';
import type { TopUpWalletFormValues } from './top-up-wallet-schema';

interface TopUpWalletDialogProps {
  overageCostPerRequest: number;
}

export default function TopUpWalletDialog({
  overageCostPerRequest,
}: TopUpWalletDialogProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(values: TopUpWalletFormValues) {
    setIsSubmitting(true);
    const { result, error } = await createWalletTopUpSession(
      values.requestCount,
    );

    if (error) {
      toast.error(error);
      setIsSubmitting(false);
      return;
    }

    if (!result) {
      toast.error(FAILED_TO_TOP_UP_WALLET);
      setIsSubmitting(false);
      return;
    }

    toast.info(TOP_UP_REDIRECT_MESSAGE);
    try {
      window.location.assign(result);
    } catch {
      toast.error(FAILED_TO_TOP_UP_WALLET);
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          Top Up
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Top Up Wallet</DialogTitle>
          <DialogDescription>
            Purchase overage credits at ${overageCostPerRequest}/request.
            Credits are deducted automatically when you exceed your monthly
            quota.
          </DialogDescription>
        </DialogHeader>
        <TopUpWalletForm
          overageCostPerRequest={overageCostPerRequest}
          isSubmitting={isSubmitting}
          onSubmit={handleSubmit}
        />
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" form={TOP_UP_FORM_ID} disabled={isSubmitting}>
            {isSubmitting ? <Spinner /> : 'Purchase'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

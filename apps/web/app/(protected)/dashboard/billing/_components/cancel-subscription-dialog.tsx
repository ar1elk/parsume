'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { cancelSubscription } from '@/lib/api-server';
import {
  CONFIRM_CANCEL_TITLE,
  CONFIRM_CANCEL_DESCRIPTION,
} from '@/app/messages';

interface CancelSubscriptionDialogProps {
  periodEnd: string | null;
}

export default function CancelSubscriptionDialog({
  periodEnd,
}: CancelSubscriptionDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleCancel(e: React.MouseEvent) {
    e.preventDefault();
    setIsSubmitting(true);

    const { result, error } = await cancelSubscription();

    if (error) {
      toast.error(error);
    } else {
      toast.success(result);
    }

    setIsSubmitting(false);
  }

  const formattedDate = periodEnd
    ? new Date(periodEnd).toLocaleDateString()
    : 'the end of your billing period';

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="sm">
          Cancel Subscription
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{CONFIRM_CANCEL_TITLE}</AlertDialogTitle>
          <AlertDialogDescription>
            {CONFIRM_CANCEL_DESCRIPTION} You will retain access until{' '}
            <strong>{formattedDate}</strong>.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isSubmitting}>
            Keep Subscription
          </AlertDialogCancel>
          <AlertDialogAction onClick={handleCancel} disabled={isSubmitting}>
            {isSubmitting ? <Spinner /> : 'Yes, Cancel'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

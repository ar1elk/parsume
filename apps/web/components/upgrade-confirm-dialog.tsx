'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Spinner } from '@/components/ui/spinner';

interface UpgradeConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fromName: string;
  toName: string;
  toPrice: string;
  loading: boolean;
  onConfirm: () => void;
}

export default function UpgradeConfirmDialog({
  open,
  onOpenChange,
  fromName,
  toName,
  toPrice,
  loading,
  onConfirm,
}: UpgradeConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Upgrade from {fromName} to {toName}?
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2 text-sm">
              <p>
                Your plan changes immediately. Your saved payment method will be
                charged the prorated price difference for the time remaining in
                your current billing cycle.
              </p>
              <p className="text-muted-foreground">
                From the next billing cycle:{' '}
                <span className="font-semibold text-foreground">
                  {toPrice}/month
                </span>{' '}
                for {toName}. Polar will email you a receipt with the exact
                amount charged today.
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={loading}
            onClick={(e) => {
              e.preventDefault();
              onConfirm();
            }}
          >
            {loading ? <Spinner /> : `Upgrade to ${toName}`}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

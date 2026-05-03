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
            Change from {fromName} to {toName}?
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2 text-sm">
              <p>
                A prorated charge for the time remaining in your current billing
                cycle will be applied to your saved payment method. Any
                available account credit (e.g. from a recent downgrade) is
                applied first, so the actual charge today may be lower.
              </p>
              <p>
                From the next billing cycle, you will be charged{' '}
                <span className="font-semibold text-foreground">
                  {toPrice}/month
                </span>{' '}
                for {toName}.
              </p>
              <p className="text-xs text-muted-foreground">
                Polar will email you a receipt with the exact amount charged
                today.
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
            {loading ? <Spinner /> : `Confirm ${toName}`}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

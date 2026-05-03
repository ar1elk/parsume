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
                Your plan changes immediately. Nothing will be charged today —
                the prorated price difference for the time remaining in your
                current cycle is applied to your next renewal invoice.
              </p>
              <p className="text-muted-foreground">
                From the next billing cycle:{' '}
                <span className="font-semibold text-foreground">
                  {toPrice}/month
                </span>{' '}
                for {toName}.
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

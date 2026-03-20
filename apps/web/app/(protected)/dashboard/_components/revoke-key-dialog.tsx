'use client';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import type { ApiKeyListItem } from '@/lib/api-server.types';

interface RevokeKeyDialogProps {
  revokeTarget: ApiKeyListItem | null;
  revoking: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirmRevoke: () => void;
}

export default function RevokeKeyDialog({
  revokeTarget,
  revoking,
  onOpenChange,
  onConfirmRevoke,
}: RevokeKeyDialogProps) {
  return (
    <AlertDialog open={!!revokeTarget} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Revoke API Key</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to revoke the key &quot;{revokeTarget?.name}
            &quot;? This action cannot be undone. Any applications using this
            key will immediately lose access.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={revoking}>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            onClick={onConfirmRevoke}
            disabled={revoking}
          >
            {revoking ? <Spinner /> : 'Revoke Key'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

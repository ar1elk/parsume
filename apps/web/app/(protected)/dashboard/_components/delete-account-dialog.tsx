'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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

interface DeleteAccountDialogProps {
  isOpen: boolean;
  deleting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirmDelete: (password: string) => Promise<void>;
}

export default function DeleteAccountDialog({
  isOpen,
  deleting,
  onOpenChange,
  onConfirmDelete,
}: DeleteAccountDialogProps) {
  const [password, setPassword] = useState('');

  function handleOpenChange(open: boolean) {
    if (!open) {
      setPassword('');
    }
    onOpenChange(open);
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete your account?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete your account, all API keys, usage
            history, and plan data. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="py-2">
          <Label htmlFor="delete-password">
            Enter your password to confirm
          </Label>
          <Input
            id="delete-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={deleting}
            className="mt-2"
            autoComplete="current-password"
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            onClick={(e) => {
              e.preventDefault();
              onConfirmDelete(password);
            }}
            disabled={deleting || password.length === 0}
          >
            {deleting ? <Spinner /> : 'Delete Account'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

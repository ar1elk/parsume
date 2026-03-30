'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { HOME_ENDPOINT } from '@/lib/constants';
import { signOut } from '@/app/auth/actions';
import { deleteAccount } from '@/lib/api-server';
import DeleteAccountDialog from './delete-account-dialog';

interface DashboardHeaderProps {
  email: string;
}

export default function DashboardHeader({ email }: DashboardHeaderProps) {
  const [signingOut, setSigningOut] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    const { result, error } = await signOut();

    if (error) {
      toast.error(error);
      setSigningOut(false);
      return;
    }

    toast.success(result);
    window.location.replace(HOME_ENDPOINT);
  }

  async function handleDeleteAccount(password: string) {
    setDeleting(true);
    const { result, error } = await deleteAccount(password);

    if (error) {
      toast.error(error);
      setDeleting(false);
      return;
    }

    // Clear session cookies before navigating away.
    // The user is already deleted so signOut may fail — ignore errors.
    try {
      await signOut();
    } catch {
      // User already deleted — session cleanup is best-effort
    }
    toast.success(result);
    window.location.replace(HOME_ENDPOINT);
  }

  return (
    <div className="mb-8">
      <Link
        href={HOME_ENDPOINT}
        className="mb-4 inline-flex min-h-[44px] items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to home
      </Link>
      <div className="flex items-center justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="truncate text-sm text-muted-foreground">{email}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setDeleteDialogOpen(true)}
          >
            Delete Account
          </Button>
          <DeleteAccountDialog
            isOpen={deleteDialogOpen}
            deleting={deleting}
            onOpenChange={setDeleteDialogOpen}
            onConfirmDelete={handleDeleteAccount}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            {signingOut ? <Spinner /> : 'Sign Out'}
          </Button>
        </div>
      </div>
    </div>
  );
}

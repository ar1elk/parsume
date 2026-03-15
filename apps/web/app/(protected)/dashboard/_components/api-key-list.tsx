'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Key, Trash2 } from 'lucide-react';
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
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import type { ApiKeyListItem } from '@/lib/api-server';
import { revokeApiKey } from '@/lib/api-server';
import { useBroadcastChannel } from '@/hooks/use-broadcast-channel';
import { API_KEYS_CHANNEL_NAME } from '../consts';
import GenerateKeyDialog from './generate-key-dialog';

interface ApiKeyListProps {
  initialKeys: ApiKeyListItem[];
}

export default function ApiKeyList({ initialKeys }: ApiKeyListProps) {
  const router = useRouter();
  const [keys, setKeys] = useState(initialKeys);
  const [revokeTarget, setRevokeTarget] = useState<ApiKeyListItem | null>(null);
  const [revoking, setRevoking] = useState(false);
  const { message } = useBroadcastChannel<string>(API_KEYS_CHANNEL_NAME);

  useEffect(() => {
    if (message) {
      router.refresh();
    }
  }, [message, router]);

  const activeKeys = keys.filter((k) => !k.revoked);

  function handleKeyGenerated(newKey: ApiKeyListItem) {
    setKeys((prev) => [newKey, ...prev]);
  }

  async function handleConfirmRevoke() {
    if (!revokeTarget) return;
    setRevoking(true);

    const { result, error } = await revokeApiKey(revokeTarget.id);
    if (error) {
      toast.error(error);
    } else {
      toast.success(result);
      setKeys((prev) =>
        prev.map((k) =>
          k.id === revokeTarget.id ? { ...k, revoked: true } : k,
        ),
      );
    }

    setRevokeTarget(null);
    setRevoking(false);
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-lg">API Keys</CardTitle>
              <CardDescription>
                Manage your API keys. Keys are used to authenticate API
                requests.
              </CardDescription>
            </div>
            <GenerateKeyDialog onKeyGenerated={handleKeyGenerated} />
          </div>
        </CardHeader>
        <CardContent>
          {activeKeys.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Key
                aria-hidden="true"
                className="mb-3 h-8 w-8 text-muted-foreground"
              />
              <p className="text-sm text-muted-foreground">
                No API keys yet. Generate one to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeKeys.map((key) => (
                <div
                  key={key.id}
                  className="flex items-center justify-between rounded-md border p-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium">
                        {key.name}
                      </span>
                      <code className="rounded bg-muted px-1.5 py-0.5 text-xs font-mono">
                        {key.prefix}...
                      </code>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Created {new Date(key.createdAt).toLocaleDateString()}
                      {key.lastUsedAt && (
                        <>
                          {' '}
                          &middot; Last used{' '}
                          {new Date(key.lastUsedAt).toLocaleDateString()}
                        </>
                      )}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setRevokeTarget(key)}
                    aria-label={`Revoke key ${key.name}`}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={!!revokeTarget}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
      >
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
              onClick={handleConfirmRevoke}
              disabled={revoking}
            >
              {revoking ? <Spinner /> : 'Revoke Key'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

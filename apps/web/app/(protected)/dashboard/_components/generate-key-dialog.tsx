'use client';

import { useState } from 'react';
import { Copy, Eye, EyeOff, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import type { ApiKeyListItem } from '@/lib/api-server.types';
import { generateApiKey } from '@/lib/api-server';
import { useBroadcastChannel } from '@/hooks/use-broadcast-channel';
import {
  SUCCESSFULLY_GENERATED_KEY,
  SUCCESSFULLY_COPIED_KEY,
} from '@/app/messages';
import { API_KEYS_CHANNEL_NAME } from '../consts';

interface GenerateKeyDialogProps {
  onKeyGenerated: (key: ApiKeyListItem) => void;
}

export default function GenerateKeyDialog({
  onKeyGenerated,
}: GenerateKeyDialogProps) {
  const { sendMessage } = useBroadcastChannel<string>(API_KEYS_CHANNEL_NAME);
  const [open, setOpen] = useState(false);
  const [keyName, setKeyName] = useState('Default');
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [showKey, setShowKey] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  function handleClose() {
    setOpen(false);
    setGeneratedKey(null);
    setKeyName('Default');
    setShowKey(true);
    setCopied(false);
  }

  async function handleGenerate() {
    setGenerating(true);
    const { result, error } = await generateApiKey(keyName);

    if (error) {
      toast.error(error);
      setGenerating(false);
      return;
    }

    // Safe: discriminated union guarantees result is defined when error is undefined
    const key = result!;
    setGeneratedKey(key.key);
    setShowKey(true);
    setCopied(false);
    toast.success(SUCCESSFULLY_GENERATED_KEY);
    sendMessage({ type: SUCCESSFULLY_GENERATED_KEY, data: key.id });
    onKeyGenerated({
      id: key.id,
      prefix: key.prefix,
      name: key.name,
      createdAt: key.createdAt,
      lastUsedAt: null,
      revoked: false,
    });
    setGenerating(false);
  }

  function handleCopy() {
    if (generatedKey) {
      navigator.clipboard.writeText(generatedKey);
      setCopied(true);
      toast.success(SUCCESSFULLY_COPIED_KEY);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) handleClose();
        else setOpen(true);
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus aria-hidden="true" className="mr-1 h-4 w-4" />
          Generate Key
        </Button>
      </DialogTrigger>
      <DialogContent>
        {generatedKey ? (
          <>
            <DialogHeader>
              <DialogTitle>API Key Generated</DialogTitle>
              <DialogDescription>
                Copy your API key now. You won&apos;t be able to see it again.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <code className="flex-1 rounded bg-muted p-3 text-sm font-mono break-all">
                  {showKey ? generatedKey : '••••••••••••••••••••••••'}
                </code>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowKey(!showKey)}
                  aria-label={showKey ? 'Hide key' : 'Show key'}
                >
                  {showKey ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <Button
                className="w-full"
                onClick={handleCopy}
                variant={copied ? 'secondary' : 'default'}
                aria-live="polite"
              >
                <Copy aria-hidden="true" className="mr-1 h-4 w-4" />
                {copied ? 'Copied!' : 'Copy to Clipboard'}
              </Button>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={handleClose}>
                Done
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Generate New API Key</DialogTitle>
              <DialogDescription>
                Give your key a name to identify it later.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="key-name">Key Name</Label>
              <Input
                id="key-name"
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                placeholder="e.g., Production, Development"
                maxLength={50}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button onClick={handleGenerate} disabled={generating}>
                {generating ? <Spinner /> : 'Generate'}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

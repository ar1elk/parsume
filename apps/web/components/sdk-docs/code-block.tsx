'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface CodeBlockProps {
  code: string;
  title?: string;
}

export default function CodeBlock({ code, title }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable (e.g., non-HTTPS, permissions denied)
    }
  }

  return (
    <div className="group relative">
      {title && (
        <div className="rounded-t-md border border-b-0 bg-muted/50 px-4 py-2 font-mono text-xs text-muted-foreground">
          {title}
        </div>
      )}
      <div
        className={`relative overflow-x-auto bg-muted p-4 font-mono text-sm leading-relaxed ${title ? 'rounded-b-md border border-t-0' : 'rounded-md'}`}
      >
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-2 top-2 h-8 w-8 opacity-0 transition-opacity group-hover:opacity-100"
          onClick={handleCopy}
          aria-label="Copy code"
        >
          {copied ? (
            <Check className="h-4 w-4 text-green-500" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </Button>
        <pre className="whitespace-pre-wrap">{code}</pre>
      </div>
    </div>
  );
}

'use client';

import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { TabKey, TabDefinition } from './types';

interface TabHeaderProps {
  tabs: TabDefinition[];
  activeTab: TabKey;
  onTabChange: (key: TabKey) => void;
  onCopy: () => void;
  copied: boolean;
}

export default function TabHeader({
  tabs,
  activeTab,
  onTabChange,
  onCopy,
  copied,
}: TabHeaderProps) {
  return (
    <div className="flex items-center justify-between border-b border-border bg-secondary/50 px-2 sm:px-4">
      <div
        role="tablist"
        aria-label="Code examples"
        className="flex overflow-x-auto"
      >
        {tabs.map((tab) => (
          <button
            key={tab.key}
            role="tab"
            aria-selected={activeTab === tab.key}
            aria-controls={`tabpanel-${tab.key}`}
            id={`tab-${tab.key}`}
            onClick={() => onTabChange(tab.key)}
            className={`min-h-[44px] px-3 py-3 text-sm font-medium transition-colors sm:px-4 ${
              activeTab === tab.key
                ? 'border-b-2 border-primary text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={onCopy}
        className="gap-2"
        aria-live="polite"
      >
        {copied ? (
          <>
            <Check className="h-4 w-4" />
            Copied
          </>
        ) : (
          <>
            <Copy className="h-4 w-4" />
            Copy
          </>
        )}
      </Button>
    </div>
  );
}

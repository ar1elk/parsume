import type { TabKey } from './types';
import { highlightSyntax } from './syntax-highlight';

interface CodeContentProps {
  code: string;
  tabKey: TabKey;
}

export default function CodeContent({ code, tabKey }: CodeContentProps) {
  return (
    <div
      role="tabpanel"
      id={`tabpanel-${tabKey}`}
      aria-labelledby={`tab-${tabKey}`}
      className="overflow-x-auto p-4"
    >
      <pre className="font-mono text-sm leading-relaxed">
        <code className="text-foreground">
          {code.split('\n').map((line, i) => (
            <div key={i} className="flex">
              <span className="mr-4 select-none text-muted-foreground/50">
                {(i + 1).toString().padStart(2, '0')}
              </span>
              <span>{highlightSyntax(line, tabKey)}</span>
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}

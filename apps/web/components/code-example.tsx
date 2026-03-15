'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';

const COPY_RESET_DELAY_MS = 2000;

const curlExample = `curl -X POST https://api.cheetah-res.com/resume/parse \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: multipart/form-data" \\
  -F "resume=@resume.pdf"`;

const nodeExample = `import { CheetahRes } from "@cheetah-res/sdk";
import { readFileSync } from "fs";

const client = new CheetahRes({
  apiKey: "YOUR_API_KEY",
});

const parsed = await client.parse({
  file: readFileSync("resume.pdf"),
  filename: "resume.pdf",
});

console.log(parsed.personal_info?.full_name);
console.log(parsed.skills?.technical);`;

const pythonExample = `from cheetah_res import CheetahRes

client = CheetahRes(api_key="YOUR_API_KEY")

parsed = client.parse("resume.pdf")

print(parsed.personal_info.full_name)
print(parsed.skills.technical)`;

const responseExample = `{
  "personal_info": {
    "full_name": "Jane Smith",
    "email": "jane.smith@email.com",
    "phone": "+1 (555) 123-4567",
    "location": "San Francisco, CA",
    "linkedin": "linkedin.com/in/janesmith",
    "github": "github.com/janesmith",
    "website": null,
    "portfolio": null
  },
  "summary": "Senior engineer with 6 years...",
  "experience": [
    {
      "company": "TechCorp Inc.",
      "title": "Senior Software Engineer",
      "location": "San Francisco, CA",
      "start_date": "2021-03",
      "end_date": null,
      "is_current": true,
      "description": "Full-stack development...",
      "achievements": [
        "Led team of 5 engineers",
        "Reduced API latency by 40%"
      ],
      "technologies": ["TypeScript", "AWS"]
    }
  ],
  "education": [
    {
      "institution": "UC Berkeley",
      "degree": "B.S.",
      "field_of_study": "Computer Science",
      "start_date": "2014-09",
      "end_date": "2018-05",
      "gpa": "3.8",
      "honors": "Cum Laude"
    }
  ],
  "skills": {
    "technical": ["Python", "TypeScript"],
    "languages": ["JavaScript", "Go"],
    "frameworks": ["NestJS", "React"],
    "tools": ["AWS", "PostgreSQL"],
    "soft_skills": ["Leadership"],
    "certifications": ["AWS Solutions Architect"],
    "other": []
  },
  "projects": [],
  "languages": [
    { "language": "English", "proficiency": "native" }
  ],
  "total_years_experience": 6,
  "seniority_level": "senior"
}`;

type TabKey = 'curl' | 'node' | 'python' | 'response';

interface TabDefinition {
  key: TabKey;
  label: string;
}

const TABS: TabDefinition[] = [
  { key: 'curl', label: 'cURL' },
  { key: 'node', label: 'Node.js' },
  { key: 'python', label: 'Python' },
  { key: 'response', label: 'Response' },
];

const CODE: Record<TabKey, string> = {
  curl: curlExample,
  node: nodeExample,
  python: pythonExample,
  response: responseExample,
};

export default function CodeExample() {
  const [activeTab, setActiveTab] = useState<TabKey>('curl');
  const [copied, setCopied] = useState(false);

  async function copyToClipboard() {
    await navigator.clipboard.writeText(CODE[activeTab]);
    setCopied(true);
    setTimeout(() => setCopied(false), COPY_RESET_DELAY_MS);
  }

  return (
    <section id="code" className="py-24 md:py-32">
      <div className="container mx-auto px-4">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            Simple integration
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Get started with just a few lines of code
          </p>
        </div>

        <div className="mx-auto mt-12 max-w-3xl">
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <TabHeader
              tabs={TABS}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              onCopy={copyToClipboard}
              copied={copied}
            />
            <CodeContent code={CODE[activeTab]} tabKey={activeTab} />
          </div>
        </div>
      </div>
    </section>
  );
}

interface TabHeaderProps {
  tabs: TabDefinition[];
  activeTab: TabKey;
  onTabChange: (key: TabKey) => void;
  onCopy: () => void;
  copied: boolean;
}

function TabHeader({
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

interface CodeContentProps {
  code: string;
  tabKey: TabKey;
}

function CodeContent({ code, tabKey }: CodeContentProps) {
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

function highlightSyntax(line: string, type: TabKey) {
  if (type === 'response') {
    return highlightJson(line);
  }
  if (type === 'python') {
    return highlightPython(line);
  }
  return highlightCode(line);
}

function highlightJson(line: string) {
  const tokens: React.ReactNode[] = [];
  const regex = /("(?:[^"\\]|\\.)*")(\s*:\s*)?|(\d+)|([^"0-9]+)/g;
  let match;
  let i = 0;

  while ((match = regex.exec(line)) !== null) {
    const [, quoted, colon, num, text] = match;

    if (quoted && colon) {
      // JSON key
      tokens.push(
        <span key={i++} className="text-primary">
          {quoted}
        </span>,
      );
      tokens.push(<span key={i++}>{colon}</span>);
    } else if (quoted) {
      // JSON string value
      tokens.push(
        <span key={i++} className="text-emerald-400">
          {quoted}
        </span>,
      );
    } else if (num) {
      // Number
      tokens.push(
        <span key={i++} className="text-amber-400">
          {num}
        </span>,
      );
    } else if (text) {
      tokens.push(<span key={i++}>{text}</span>);
    }
  }

  return tokens.length > 0 ? tokens : line;
}

function highlightPython(line: string) {
  const highlighted = line
    .replace(/\b(from|import|print)\b/g, '<keyword>$1</keyword>')
    .replace(/(\"[^\"]*\")|(\'[^\']*\')/g, '<string>$1$2</string>');

  return parseHighlighted(highlighted);
}

function highlightCode(line: string) {
  const highlighted = line
    .replace(
      /(curl|const|await|fetch|import|readFileSync|console)/g,
      '<keyword>$1</keyword>',
    )
    .replace(
      /('https?:\/\/[^']+')|(\"https?:\/\/[^\"]+\")/g,
      '<string>$1$2</string>',
    )
    .replace(/('Bearer [^']+')|(\"Bearer [^\"]+\")/g, '<string>$1$2</string>')
    .replace(
      /('Content-Type[^']+')|(\"Content-Type[^\"]+\")/g,
      '<string>$1$2</string>',
    )
    .replace(
      /('Authorization[^']+')|(\"Authorization[^\"]+\")/g,
      '<string>$1$2</string>',
    )
    .replace(/('POST')|(\"POST\")/g, '<string>$1$2</string>')
    .replace(
      /(\"@cheetah-res\/sdk\")|(\"resume\.pdf\")/g,
      '<string>$1$2</string>',
    )
    .replace(/(\"fs\")/g, '<string>$1</string>');

  return parseHighlighted(highlighted);
}

function parseHighlighted(highlighted: string) {
  return highlighted
    .split(/(<keyword>|<\/keyword>|<string>|<\/string>)/)
    .map((part, i) => {
      if (
        part === '<keyword>' ||
        part === '</keyword>' ||
        part === '<string>' ||
        part === '</string>'
      )
        return null;
      const prevPart = highlighted.split(
        /(<keyword>|<\/keyword>|<string>|<\/string>)/,
      )[i - 1];
      if (prevPart === '<keyword>') {
        return (
          <span key={i} className="text-primary">
            {part}
          </span>
        );
      }
      if (prevPart === '<string>') {
        return (
          <span key={i} className="text-emerald-400">
            {part}
          </span>
        );
      }
      return <span key={i}>{part}</span>;
    });
}

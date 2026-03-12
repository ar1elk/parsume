"use client"

import { useState } from "react"
import { Check, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"

const curlExample = `curl -X POST https://api.resumeai.dev/v1/resume/parse \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: multipart/form-data" \\
  -F "file=@resume.pdf"`

const fetchExample = `const response = await fetch('https://api.resumeai.dev/v1/resume/parse', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer YOUR_API_KEY',
  },
  body: formData,
});

const data = await response.json();`

const responseExample = `{
  "status": "success",
  "data": {
    "name": "Jane Smith",
    "email": "jane.smith@email.com",
    "phone": "+1 (555) 123-4567",
    "experience": [
      {
        "company": "TechCorp Inc.",
        "title": "Senior Software Engineer",
        "duration": "2021-present",
        "highlights": [
          "Led team of 5 engineers",
          "Reduced API latency by 40%"
        ]
      }
    ],
    "skills": ["Python", "TypeScript", "AWS", "PostgreSQL"],
    "education": [
      {
        "institution": "MIT",
        "degree": "B.S. Computer Science",
        "year": 2018
      }
    ]
  }
}`

type TabKey = "curl" | "fetch" | "response"

export function CodeExample() {
  const [activeTab, setActiveTab] = useState<TabKey>("curl")
  const [copied, setCopied] = useState(false)

  const tabs: { key: TabKey; label: string }[] = [
    { key: "curl", label: "cURL" },
    { key: "fetch", label: "JavaScript" },
    { key: "response", label: "Response" }
  ]

  const code: Record<TabKey, string> = {
    curl: curlExample,
    fetch: fetchExample,
    response: responseExample
  }

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(code[activeTab])
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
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
            {/* Tab header */}
            <div className="flex items-center justify-between border-b border-border bg-secondary/50 px-4">
              <div className="flex">
                {tabs.map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`px-4 py-3 text-sm font-medium transition-colors ${
                      activeTab === tab.key
                        ? "border-b-2 border-primary text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={copyToClipboard}
                className="gap-2"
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
            
            {/* Code content */}
            <div className="overflow-x-auto p-4">
              <pre className="font-mono text-sm leading-relaxed">
                <code className="text-foreground">
                  {code[activeTab].split('\n').map((line, i) => (
                    <div key={i} className="flex">
                      <span className="mr-4 select-none text-muted-foreground/50">{(i + 1).toString().padStart(2, '0')}</span>
                      <span>{highlightSyntax(line, activeTab)}</span>
                    </div>
                  ))}
                </code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function highlightSyntax(line: string, type: TabKey) {
  if (type === "response") {
    // JSON highlighting
    return line
      .replace(/"([^"]+)":/g, '<span class="text-primary">"$1"</span>:')
      .replace(/: "([^"]+)"/g, ': <span class="text-emerald-400">"$1"</span>')
      .replace(/: (\d+)/g, ': <span class="text-amber-400">$1</span>')
      .split(/<span|<\/span>/)
      .map((part, i) => {
        if (part.startsWith(' class="text-primary">"')) {
          const content = part.match(/>"([^<]+)"</)?.[1]
          return <span key={i} className="text-primary">{`"${content}"`}</span>
        }
        if (part.startsWith(' class="text-emerald-400">"')) {
          const content = part.match(/>"([^<]+)"</)?.[1]
          return <span key={i} className="text-emerald-400">{`"${content}"`}</span>
        }
        if (part.startsWith(' class="text-amber-400">')) {
          const content = part.match(/>(\d+)</)?.[1]
          return <span key={i} className="text-amber-400">{content}</span>
        }
        return part
      })
  }
  
  // cURL/JavaScript highlighting
  const highlighted = line
    .replace(/(curl|const|await|fetch)/g, '<keyword>$1</keyword>')
    .replace(/('https?:\/\/[^']+')|(\"https?:\/\/[^\"]+\")/g, '<string>$1$2</string>')
    .replace(/('Bearer [^']+')|(\"Bearer [^\"]+\")/g, '<string>$1$2</string>')
    .replace(/('Content-Type[^']+')|(\"Content-Type[^\"]+\")/g, '<string>$1$2</string>')
    .replace(/('Authorization[^']+')|(\"Authorization[^\"]+\")/g, '<string>$1$2</string>')
    .replace(/('POST')|(\"POST\")/g, '<string>$1$2</string>')
  
  return highlighted.split(/(<keyword>|<\/keyword>|<string>|<\/string>)/).map((part, i) => {
    if (part === '<keyword>' || part === '</keyword>' || part === '<string>' || part === '</string>') return null
    const prevPart = highlighted.split(/(<keyword>|<\/keyword>|<string>|<\/string>)/)[i - 1]
    if (prevPart === '<keyword>') {
      return <span key={i} className="text-primary">{part}</span>
    }
    if (prevPart === '<string>') {
      return <span key={i} className="text-emerald-400">{part}</span>
    }
    return <span key={i}>{part}</span>
  })
}

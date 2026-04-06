'use client';

import { useState } from 'react';
import type { TabKey, TabDefinition } from './code-example/types';
import TabHeader from './code-example/tab-header';
import CodeContent from './code-example/code-content';
import ScrollReveal from './scroll-reveal';

const COPY_RESET_DELAY_MS = 2000;

const curlExample = `curl -X POST https://api.parsume.com/resume/parse \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: multipart/form-data" \\
  -F "resume=@resume.pdf"`;

const nodeExample = `import { Parsume } from "@parsume/sdk";

const client = new Parsume({
  apiKey: "YOUR_API_KEY",
});

const parsed = await client.parse({
  file: "resume.pdf",
});

console.log(parsed.personal_info?.full_name);
console.log(parsed.skills?.technical);`;

const pythonExample = `from parsume import Parsume

client = Parsume(api_key="YOUR_API_KEY")

parsed = client.parse("resume.pdf")

print(parsed.personal_info.full_name)
print(parsed.skills.technical)`;

const goExample = `package main

import (
	"context"
	"fmt"
	"log"

	"github.com/ar1elk/parsume/packages/sdk-go"
)

func main() {
	client, err := parsume.NewClient("YOUR_API_KEY")
	if err != nil {
		log.Fatal(err)
	}

	parsed, err := client.Parse(
		context.Background(),
		parsume.FileFromPath("resume.pdf"),
	)
	if err != nil {
		log.Fatal(err)
	}

	fmt.Println(*parsed.PersonalInfo.FullName)
	fmt.Println(parsed.Skills.Technical)
}`;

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

const TABS: TabDefinition[] = [
  { key: 'curl', label: 'cURL' },
  { key: 'node', label: 'Node.js' },
  { key: 'python', label: 'Python' },
  { key: 'go', label: 'Go' },
  { key: 'response', label: 'Response' },
];

const CODE: Record<TabKey, string> = {
  curl: curlExample,
  node: nodeExample,
  python: pythonExample,
  go: goExample,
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
    <section
      id="code"
      className="border-y border-border bg-secondary/30 py-24 md:py-32"
    >
      <div className="container mx-auto px-4">
        <ScrollReveal>
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
              Simple integration
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Get started with just a few lines of code
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.15}>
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
        </ScrollReveal>
      </div>
    </section>
  );
}

# Cheetah-Res Marketing Guide: Zero to Revenue

**Context:** You're in Israel, building a lifestyle business ($10K MRR target, 5-10 hrs/week). This guide is ordered from easiest/fastest wins to longer-term plays. Every recommendation has been verified as active and legitimate as of April 2026.

**Your product:** AI-powered resume analysis API with 4 endpoints (parse, match, gaps, score). Pricing: $5 starter pack, $29-$199/mo subscriptions. No free tier.

---

## Part 1: API Directories & Marketplaces (Easy Wins)

### What to Prepare Before Listing Anything

Before you submit to a single directory, have these ready:

1. **OpenAPI/Swagger spec** — Your `/docs` endpoint already serves this. Export the JSON/YAML file. Every serious directory wants a machine-readable spec.
2. **Logo** — 512x512 PNG, clean on white and dark backgrounds. Use it everywhere for brand consistency.
3. **One-paragraph description (under 250 words):**
   > "Cheetah-Res is an AI-powered resume analysis API with 4 endpoints: parse resumes into structured JSON, match candidates to job descriptions, identify skill gaps, and score resume quality. Supports PDF and DOCX. Returns structured JSON. No free tier — starts at $5 for 50 requests. Built for ATS builders, HR tech startups, and staffing platforms."
4. **API base URL and docs URL** — `https://api.cheetah-res.com` and `https://api.cheetah-res.com/docs`
5. **Code examples** — curl, Node.js, and Python snippets for at least the `/resume/parse` endpoint.
6. **Pricing page** — A clear page on your marketing site showing all tiers.

---

### Tier 1: API Directories That Accept Paid APIs

These are directories that list your API and link to your docs. The value is SEO backlinks and developer discovery. All entries below have been verified to accept paid APIs.

#### 1. APIs.guru (OpenAPI Directory)
- **URL:** https://apis.guru
- **Submission page:** https://apis.guru/add-api
- **Status:** Active. "Wikipedia for Web APIs." Accepts both free and paid APIs.
- **Cost:** Free.
- **How to submit:** Provide a stable URL to your OpenAPI spec (JSON or YAML). They aggregate definitions and keep them updated automatically.
- **Requirements:** Machine-readable API definition (OpenAPI 2.0 or 3.x). API must be public, persistent, and useful.
- **Recommendation:** Easy win. Takes 5 minutes. Good backlink.

#### 2. PublicAPIs.dev
- **URL:** https://publicapis.dev
- **Status:** Active (last submissions April 2026). 1,400+ APIs listed. Accepts paid APIs.
- **Cost:** Free.
- **How to submit:** Click "Submit API" in the header navigation. Fill in API details.
- **Recommendation:** Active community, accepts paid APIs. Submit early.

#### 3. PublicAPIs.io
- **URL:** https://publicapis.io
- **Submission page:** https://publicapis.io/submit
- **Status:** Active. 1,000+ APIs, 37,000+ monthly developer visitors.
- **Cost:** Free listing (goes live in 4-5 weeks) or Pro listing ($99, live in 72 hours).
- **How to submit:** Submit via form. Must be documented and not spam.
- **Recommendation:** Free listing is worth it for the backlink. Skip the $99 Pro until you have traction.

---

### Tier 2: General SaaS/Startup Directories (SEO Backlinks)

These aren't API-specific, but listing here builds backlinks and domain authority. Spend 1-2 hours one afternoon submitting to all of them.

#### 6. Product Hunt
- **URL:** https://producthunt.com
- **Status:** Active. ~100M products featured.
- **Cost:** Free to launch.
- **When:** Don't list here yet. Save this for a proper launch event (see Part 3). You only get one shot.

#### 7. Crunchbase
- **URL:** https://crunchbase.com
- **Cost:** Free basic profile.
- **How:** Create a company profile for Cheetah-Res. Adds legitimacy.

#### 8. AngelList (Wellfound)
- **URL:** https://wellfound.com
- **Cost:** Free.
- **How:** Create a startup profile.

#### 9. SaaS-Specific Directories (Batch Submit)
These directories exist primarily for backlinks. Submit to 20-30 in one sitting:

- **Launchpedia** — https://launchpedia.co/list-my-saas/ (list of 150+ directories)
- **GetLeadWave** — https://getleadwave.io/list-of-saas-directories (170+ directories)
- **SubmitSaaS** — https://submitsaas.com (paid service, submits to 100+ directories for you)
- **SaasPedia** — https://saaspedia.io (submits to 300+ directories)
- **awesome-saas-directories** — https://github.com/mahseema/awesome-saas-directories (curated list on GitHub)

**Recommendation:** Use the free lists (Launchpedia, GetLeadWave, awesome-saas-directories) to manually submit to the top 20-30 directories. Don't pay for submission services — it's just form-filling. Spend 2 hours on a weekend and knock them all out.

---

### Excluded / Do Not Use

| Directory | Status | Notes |
|-----------|--------|-------|
| **ProgrammableWeb** | DEAD | Shut down February 2023 by MuleSoft/Salesforce. Do not waste time here. |
| **public-apis (GitHub)** | FREE ONLY | Explicitly rejects paid APIs: "must have full, free access." No free tier = instant PR rejection. |
| **API List (apilist.fun)** | FREE ONLY | Lists "free APIs for programmers." 90% free. Paid APIs unlikely to be accepted. |
| **Nordic APIs** | NO DIRECTORY | Blog/media company, not an API directory. No submission page for API listings. Guest posts are possible (see Part 2: SEO). |
| **RapidAPI Hub** | SKIP | 20-25% commission. We have our own website and billing — no reason to give away revenue. |
| **APILayer** | SKIP | 15% commission. Same reason. |
| **Zyla API Hub** | SKIP | 20% commission + punitive uptime penalties. Not worth it. |
| **API.Market** | SKIP | Commission-based marketplace. We sell direct. |

---

### Integration Directories (Bonus)

Once you have working integrations, list on these:

- **Zapier** — https://zapier.com/developer — Build a Zapier integration, get listed in their app directory
- **Make.com (Integromat)** — https://make.com — Same concept
- **n8n** — https://n8n.io — Open-source workflow automation, community integrations

These are in your GTM plan already. Prioritize after SDKs are published.

---

## Part 2: Content & SEO

### The Strategy

Developers find APIs by Googling problems. Your blog posts need to rank for those searches. This is the highest-leverage marketing activity for a developer API product.

### Target Keywords (by priority)

**High intent (developers looking for a solution):**
- "resume parsing API"
- "resume parser API"
- "AI resume analysis API"
- "parse resume PDF API"
- "resume scoring API"
- "job matching API"

**Tutorial/educational (developers building something):**
- "how to parse a resume in Node.js"
- "how to parse a resume in Python"
- "build ATS from scratch"
- "resume parser tutorial"
- "extract skills from resume programmatically"

**Comparison (developers evaluating options):**
- "resume parsing API comparison 2026"
- "Affinda alternatives"
- "best resume parsing API for startups"
- "cheap resume parsing API"
- "Textkernel vs Affinda vs Cheetah-Res"

### Blog Posts to Write (in order of priority)

1. **"Resume Parsing API Comparison 2026: Affinda vs Textkernel vs Cheetah-Res"**
   - This is your #1 SEO play. Developers searching for resume parsing APIs will find this.
   - Be honest about competitors. Show pricing side-by-side. Your $5-$199 pricing vs their $800+/yr is your strongest selling point.
   - Include a comparison table with features, pricing, and code examples.

2. **"How to Parse a Resume with Node.js (3 Lines of Code)"**
   - Tutorial showing how to use your API with the Node.js SDK.
   - Target: "parse resume Node.js", "resume parser JavaScript"

3. **"How to Parse a Resume with Python"**
   - Same as above but Python. Python is huge in HR tech / data science.
   - Target: "resume parser Python", "parse resume PDF Python"

4. **"How to Build an ATS from Scratch: The Developer's Guide"**
   - Long-form guide. Position Cheetah-Res as the engine behind it.
   - Target: "build ATS from scratch", "applicant tracking system tutorial"

5. **"AI Resume Scoring: How It Works and How to Add It to Your App"**
   - Explains resume scoring methodology. Links to your `/resume/score` endpoint.
   - Target: "AI resume scoring", "resume scoring API"

### Writing Tips for Developer Blog Posts

- **Lead with the problem, not the product.** "Parsing resumes is hard because PDF is a terrible format" > "Introducing Cheetah-Res."
- **Include working code examples.** Developers copy-paste. Make it work on first try.
- **Add a live demo or playground.** Interactive > static.
- **Post on your own domain first** (for SEO juice), then cross-post to Dev.to and Hashnode a week later.
- **Aim for 1,500-2,500 words.** Long enough to rank, short enough to keep attention.
- **Add structured data (FAQ schema).** Helps with Google featured snippets.

---

## Part 3: Community & Launch

### Hacker News (Show HN)

This is potentially your biggest single-day traffic spike. Handle with care.

**When to launch:** Only when you have:
- Working API with docs
- At least one SDK (Node.js or Python)
- A clean landing page
- Pricing page
- At least one blog post / tutorial

**Title format:**
```
Show HN: Cheetah-Res - Resume parsing, matching, and scoring API for $5
```
Keep it factual. No superlatives. The HN crowd hates marketing-speak.

**Post body:**
- What it does (4 endpoints, PDF/DOCX support)
- Why you built it (gap between free/broken open-source and $800+/yr enterprise)
- How it works technically (Claude Haiku under the hood, no data storage)
- Honest limitations
- Link to docs and a code example

**Timing:**
- Tuesday or Wednesday
- 9-11 AM ET (afternoon in Israel = morning in the US)
- Never Monday (high competition) or Friday/weekend (low traffic)

**During the launch:**
- Monitor constantly for 4-6 hours
- Reply to every comment within 15 minutes
- Be honest about limitations
- Agree with criticism before defending
- Never get defensive

**Track conversions:**
- Use UTM parameters on your HN link
- Monitor signups/purchases in real-time during the launch

### Product Hunt Launch

Save this for 4-6 weeks after Show HN. Different audience, different approach.

**Pre-launch (4-6 weeks before):**
- Build a "Coming Soon" page on Product Hunt
- Collect followers / subscribers
- Line up 5-10 people to upvote and leave genuine reviews on launch day
- Prepare high-quality screenshots, a 1-minute demo video, and a GIF

**Launch day:**
- Launch at 12:01 AM Pacific Time
- Best days: Tuesday, Wednesday, or Thursday
- First comment sets the tone — write it carefully: what it is, why it matters, what to try first (under 800 characters)
- Respond to every comment
- Cross-promote on Twitter/X and LinkedIn throughout the day

**Tools:**
- hunted.space — monitor your launch in real-time
- Typefully — schedule social posts
- Dub.co — short trackable URLs

### Reddit Communities

**Where to post (sorted by relevance to your product):**

| Subreddit | Members | What to post |
|-----------|---------|-------------|
| r/SaaS | ~100K | Building-in-public updates, launch announcement |
| r/webdev | 2.4M | Tutorial posts ("How I built a resume parser API") |
| r/programming | 6.6M | Technical deep-dives only. No marketing. |
| r/Entrepreneur | 2M+ | Business journey posts |
| r/startups | 1M+ | Milestone posts |
| r/recruiting | ~60K | "Here's an API that automates resume screening" (practical angle) |
| r/cscareerquestions | 1M+ | Comment on relevant threads, don't self-promote |
| r/IndieHackers | ~50K | Revenue updates, building-in-public |
| r/ExperiencedDevs | 321K | Technical discussion only |

**Reddit rules:**
- Never make your first post a promotion. Comment helpfully for 1-2 weeks first.
- Self-promotion ratio: 90% helpful content, 10% your product.
- Frame everything as "here's how I solved X" not "buy my product."
- Stack Overflow survey: peer recommendations and community forums are the #1 way developers discover new tools (ahead of search and ads).

### Dev.to and Hashnode

- Cross-post your blog articles here 1 week after publishing on your own site.
- Dev.to has better distribution for developer content.
- Hashnode lets you use your own domain (good for SEO).
- Use the "canonical URL" field to point back to your original post (prevents duplicate content penalties).
- Engage with comments. Follow relevant tags: #api, #webdev, #python, #javascript, #resumeparsing.

### Stack Overflow

- Do NOT post about your product directly. You will get banned.
- Search for questions about resume parsing, PDF extraction, ATS building.
- Answer them helpfully and thoroughly.
- If your API is genuinely the best answer, mention it with a disclosure: "Disclosure: I built this."
- This is a long game. 1-2 answers per week. Over months, this compounds.

---

## Part 4: Developer Relations

### SDKs (Highest Priority)

Your GTM plan already includes this. Reiterating because it's critical.

**Why SDKs matter:**
- Developers don't want to write HTTP clients. They want `npm install @cheetah-res/sdk`.
- SDKs reduce time-to-first-API-call from 30 minutes to 3 minutes.
- SDKs get listed on npm/PyPI which are themselves discovery channels.
- 80% of developers say clear documentation is the #1 factor in API adoption.

**Node.js SDK (`@cheetah-res/sdk`):**
- Publish on npm
- TypeScript-first with full type definitions
- Include README with quickstart code
- Include examples/ directory with real use cases

**Python SDK (`cheetah-res`):**
- Publish on PyPI
- Type hints (Python 3.8+)
- Include examples/
- Python is dominant in HR tech / data science

**Priority:** Ship Node.js SDK first (your stack), Python second, then consider Go and Ruby later based on demand.

### GitHub Presence

- Make your SDK repos public on GitHub
- Write excellent READMEs (your README is your landing page for developers)
- Include badges (npm version, build status, license)
- Add GitHub Topics: `resume-parser`, `resume-api`, `ats`, `hr-tech`, `ai-api`
- Star relevant repos in the resume/HR space for visibility
- Consider open-sourcing a thin wrapper or utility (e.g., a resume-to-JSON schema validator) to build goodwill

### Code Examples and Tutorials

- Create a `cheetah-res-examples` repo on GitHub
- Include examples for:
  - Node.js: Parse a resume, match to job description, score quality
  - Python: Same as above
  - Next.js: Build a resume upload form with real-time parsing
  - Express.js: Build an ATS endpoint
- Each example should work out of the box with just an API key
- Link to examples from your docs, blog posts, and SDK READMEs

### API Playground

From your GTM plan: "Publish API playground (try in-browser without signup)." This is high-leverage. Let developers paste a resume and see the JSON output instantly. No signup required. This converts browsers into buyers.

---

## Part 5: Paid Channels (When Ready)

Don't touch paid channels until you have:
- At least 10 paying customers
- Proven product-market fit (customers renewing, not just signing up)
- A landing page that converts organic traffic

### Google Ads

**Keywords to bid on (exact match only):**
- `[resume parsing API]` — Highest intent
- `[resume parser API]` — Same
- `[AI resume analysis API]`
- `[ATS API]`
- `[Affinda alternative]` — Competitor keyword
- `[resume scoring API]`

**Budget:** Start at $500/mo. Measure cost-per-acquisition (CPA). If CPA < $29 (one month of Starter), scale up. If CPA > $79, optimize or pause.

**Landing pages:** Create dedicated landing pages for each ad group. Don't send ad traffic to your homepage. Dedicated pages convert 2-5x better.

### Dev Tool Sponsorships

- **Dev.to** — Sponsor listings in the feed
- **daily.dev** — News aggregator for developers. Sponsored posts reach hundreds of thousands.
- **Changelog podcast/newsletter** — Developer-focused. Expensive but high-quality audience.
- **Hacker Newsletter** — Weekly HN digest. Sponsored slots available.
- **TLDR Newsletter** — Huge developer readership. Sponsorship slots.
- **Console.dev** — Curated developer tool newsletter. Apply for a feature.

**Budget:** $200-$2,000 per sponsorship depending on the outlet. Test one at a time, measure signups.

### Affiliate Program (Phase 3)

From your GTM plan: 20% recurring commission. Set this up once you have happy customers who can refer others. Use a platform like Rewardful or FirstPromoter. Developer influencers (YouTubers, bloggers) love recurring commissions.

---

## Weekly Time Budget (5-10 hrs/week)

| Activity | Time | Frequency |
|----------|------|-----------|
| Submit to 5 directories | 1 hr | One-time (first 2 weeks) |
| Write 1 blog post | 3 hrs | Weekly (first month), then biweekly |
| Reddit/community engagement | 30 min | Daily |
| Reply to HN/PH comments | 1 hr | Launch days only |
| Answer Stack Overflow questions | 30 min | Weekly |
| SDK maintenance/updates | 1 hr | Weekly |
| Monitor analytics + iterate | 30 min | Weekly |

---

## Execution Order (First 30 Days)

**Week 1:**
- [ ] Prepare listing materials (description, logo, OpenAPI spec, code examples)
- [ ] Submit to APIs.guru, PublicAPIs.dev, PublicAPIs.io (free listing)
- [ ] Submit to 20 SaaS directories from the Launchpedia/GetLeadWave lists
- [ ] Create Crunchbase and Wellfound profiles

**Week 2:**
- [ ] Publish Node.js SDK on npm
- [ ] Write and publish blog post #1 (Resume Parsing API Comparison 2026)
- [ ] Start commenting on r/SaaS and r/webdev (no self-promotion yet)

**Week 3:**
- [ ] Publish Python SDK on PyPI
- [ ] Write blog post #2 (How to Parse a Resume with Node.js)
- [ ] Cross-post blog post #1 to Dev.to and Hashnode
- [ ] First helpful Stack Overflow answer

**Week 4:**
- [ ] Write blog post #3 (How to Parse a Resume with Python)
- [ ] Prepare Show HN post
- [ ] Launch on Show HN (Tuesday or Wednesday, 9-11 AM ET)
- [ ] Post building-in-public update on r/SaaS and Indie Hackers

**Weeks 5-8:**
- [ ] Continue weekly blog posts
- [ ] Start Product Hunt launch prep
- [ ] Cold DM 50 indie ATS/HR tool builders on GitHub (from your GTM plan)
- [ ] Launch on Product Hunt

---

## Key Metrics to Track

- **Website visitors** (by source: organic, directory referral, social, direct)
- **Signup rate** (visitors to free account)
- **Conversion rate** (free account to $5 starter pack)
- **Time to first API call** (how quickly developers integrate)
- **MRR** (monthly recurring revenue)
- **Churn rate** (who's canceling and why)
- **Cost per acquisition** (once you start paid channels)

---

## Sources

- [Zuplo: How to Promote and Market an API](https://zuplo.com/learning-center/how-to-promote-and-market-an-api)
- [Nordic APIs: 13 API Directories](https://nordicapis.com/13-api-directories-to-help-you-discover-apis/)
- [DigitalAPI: 12 Best API Marketplace Platforms 2026](https://www.digitalapi.ai/blogs/best-api-marketplaces)
- [SoftwareTestingHelp: Top 8 Best API Marketplaces 2026](https://www.softwaretestinghelp.com/best-api-marketplaces/)
- [Apidog: Top 15 API Marketplaces](https://apidog.com/blog/api-marketplace/)
- [Markepear: How to Market API Products to Developers](https://www.markepear.dev/blog/api-marketing)
- [daily.dev: API Marketing 101](https://business.daily.dev/resources/api-marketing-how-to-grow-developer-platform/)
- [Markepear: How to Launch a Dev Tool on Hacker News](https://www.markepear.dev/blog/dev-tool-hacker-news-launch)
- [Hackmamba: How to Launch on Product Hunt in 2026](https://hackmamba.io/developer-marketing/how-to-launch-on-product-hunt/)
- [Dev.to: How to Crush Your Hacker News Launch](https://dev.to/dfarrell/how-to-crush-your-hacker-news-launch-10jk)
- [daily.dev: How to Market Developer Tools on Reddit](https://business.daily.dev/resources/how-to-market-developer-tools-on-reddit-practical-guide/)
- [Prowlo: Reddit Marketing for DevTools](https://prowlo.com/blog/reddit-marketing-devtools)
- [Geekflare: Top 4 API Marketplaces to Sell Your APIs](https://geekflare.com/dev/sell-apis/)
- [Market Clarity: Platforms to Monetize Your API](https://mktclarity.com/blogs/news/list-sell-api-data)
- [Launchpedia: 150 Directories to List Your SaaS](https://launchpedia.co/list-my-saas/)
- [GetLeadWave: 170+ SaaS Directories](https://getleadwave.io/list-of-saas-directories)
- [GitHub: awesome-saas-directories](https://github.com/mahseema/awesome-saas-directories)
- [MuleSoft: ProgrammableWeb Has Been Retired](https://www.mulesoft.com/programmableweb)
- [APIs.guru: Add API](https://apis.guru/add-api)
- [PublicAPIs.dev](https://publicapis.dev/)
- [PublicAPIs.io: Submit](https://publicapis.io/submit)
- [GitHub: public-apis — CONTRIBUTING.md (free APIs only)](https://github.com/public-apis/public-apis/blob/master/CONTRIBUTING.md)

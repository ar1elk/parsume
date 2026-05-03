# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Parsume** is an AI-powered resume analysis platform. It's an npm workspaces monorepo with two apps:

- `apps/api` — NestJS REST API deployed on **Railway**
- `apps/web` — Next.js 16 marketing/landing page deployed on **Vercel**

## Commands

All commands are run from the repo root unless otherwise noted.

### API (`apps/api`)

```bash
npm run dev:api          # Start API in watch mode
npm run build:api        # Build API
cd apps/api && npm test              # Run all tests
cd apps/api && npm run test:watch    # Run tests in watch mode
cd apps/api && npm run test -- --testPathPattern=<file>  # Run single test file
cd apps/api && npm run lint          # Lint + autofix
cd apps/api && npm run format        # Prettier format

# E2E / integration tests (requires Docker for Redis tests)
cd apps/api && npx jest --config test/jest-e2e.config.ts  # Run all E2E tests
cd apps/api && npx jest --config test/jest-e2e.config.ts -- test/redis-rate-limit.integration-spec.ts  # Redis rate limit E2E only
```

### Web (`apps/web`)

```bash
npm run dev:web          # Start Next.js dev server
npm run build:web        # Build web
cd apps/web && npm run lint          # Lint web
cd apps/web && npm run format        # Prettier format
cd apps/web && npm run format:check  # Prettier check (CI)
```

### CI/CD (`.github/workflows/ci.yml`)

Runs on push/PR to `main` and `dev`:

- **API job**: Format check → Lint → Test → Build
- **Web job**: Format check → Lint → Build

## Local Development

### AI Provider

- **Development (`NODE_ENV=development`):** Uses Gemini Flash (free) — requires `GEMINI_API_KEY`
- **Production:** Uses Claude Haiku (paid) — requires `ANTHROPIC_API_KEY`
- Switching is automatic via `NODE_ENV` in `app.module.ts`

### Test Users (pre-seeded in seed.sql, password: `password123`)

- `unpaid@example.com` — Unpaid (no plan)
- `starterpack@example.com` — Starter pack (50 lifetime requests)
- `starter@example.com` — Starter tier (500/month)
- `pro@example.com` — Pro tier (2000/month)
- `enterprise@example.com` — Business tier (6000/month)

### Billing — Polar.sh (Merchant of Record)

Polar handles checkout, subscriptions, and tax/VAT compliance. Local dev uses Polar's `sandbox.polar.sh` environment.

**Required env vars (apps/api/.env):**

- `POLAR_ACCESS_TOKEN` — sandbox or production OAT. **Required scopes**: `checkouts:write`, `customer_sessions:write`, `customers:read`, `orders:read`, `subscriptions:read`, `subscriptions:write` (needed for plan-change-via-update path), `webhooks:read`.
- `POLAR_WEBHOOK_SECRET` — minted when adding a webhook endpoint in Polar dashboard
- `POLAR_SERVER` — `sandbox` (dev) or `production` (prod)
- `POLAR_PRODUCT_STARTER_PACK` / `POLAR_PRODUCT_STARTER` / `POLAR_PRODUCT_PRO` / `POLAR_PRODUCT_BUSINESS` — product IDs (per environment — sandbox and prod IDs differ)
- `WEB_URL` — used for checkout success redirect

**Webhook endpoint:** `POST <API_URL>/billing/webhook`. For local dev, expose via `ngrok http 3000` (or Polar CLI) and configure that URL in the sandbox dashboard.

**Webhook events handled:** `order.paid`, `order.refunded`, `subscription.{created,active,updated,canceled,revoked,uncanceled}`. Idempotency via `parsume.polar_webhook_events` keyed on the Standard Webhooks `webhook-id` header. Signature verification uses `@polar-sh/sdk/webhooks.validateEvent`.

**Plan lifecycle:**

- Starter pack purchase (`order.paid` + `billing_reason=purchase`) → upgrade tier, set 50 lifetime quota, auto-generate default API key.
- Starter / Pro / Business subscription (`subscription.created` / `.active`) → set tier + monthly quota + overage rate.
- `subscription.revoked` → hard downgrade to UNPAID.
- `subscription.canceled` → soft cancel (keep access until `current_period_end`).

### Services

- Supabase local: `supabase start` (API: 54321, DB: 54322, Inbucket: 54324)
- API: `npm run dev:api` (port 3000)
- Web: `npm run dev:web` (port 3001)

## Architecture

### API — NestJS (`apps/api/src/`)

The API has a single module (`AppModule`) with three services and one controller:

- **`ResumeController`** — Handles `POST /resume/{parse,match,gaps,score}`. All routes accept `multipart/form-data` with a `resume` file field (PDF or DOCX). `match` and `gaps` also require a `job_description` string body field.
- **`ResumeService`** — Orchestrates each endpoint: calls `DocumentService` to extract text, then calls `ClaudeService` with the appropriate prompt from `prompts.ts`.
- **`DocumentService`** — Extracts plain text from uploaded files. Uses `pdf-parse` for PDFs and `mammoth` for DOCX. File-type dispatch is done via a `TextResolver` map (mime type → extractor function) injected via `TEXT_RESOLVER_TOKEN`.
- **`ClaudeService`** — Thin wrapper around `@anthropic-ai/sdk`. The key method is `completeJSON<T>()` which appends a strict JSON-only system prompt, calls Claude, and parses the response.

**Dependency injection tokens** (defined in `consts.ts`) are used heavily — `ANTHROPIC_CLIENT_TOKEN`, `ANTHROPIC_MODEL_TOKEN`, `TEXT_RESOLVER_TOKEN`, `DOCUMENT_SERVICE_TOKEN`, `CLAUDE_SERVICE_TOKEN`, `MAX_FILE_SIZE_BYTES_TOKEN`. These are provided in `AppModule`.

**Required env vars for API:**

- `ANTHROPIC_API_KEY` — Anthropic API key
- `PORT` — Listening port (defaults to 3000)
- `MAX_FILE_SIZE_MB` — Max upload size in MB (defaults to 10)

### Web — Next.js (`apps/web/`)

Marketing site + authenticated dashboard. Uses the App Router (`app/`), shadcn/ui (Radix UI + Tailwind), `@vercel/analytics`, and Supabase for auth. Landing page sections are in `components/`. Protected pages (dashboard, billing) are under `app/(protected)/`.

The `CodeExample` component contains API usage examples — update it when the API URL or auth scheme changes.

## API Docs Visibility

Swagger UI at `/docs` is public and shows only the 4 resume endpoints. Internal endpoints (api-keys, usage, billing, webhooks, health) use `@ApiExcludeController()` and are hidden from Swagger but still functional behind auth. This follows the Stripe/Twilio pattern: users see only what they pay for, internal endpoints are accessed via the dashboard.

## Key Design Decisions

- **Prompts are centralized** in `apps/api/src/prompts.ts` — all Claude system prompts live there.
- **DTOs** in `apps/api/src/dto/` define both request validation (class-validator) and Swagger response shapes for all four endpoints.
- **File validation** happens in two places: `fileUploadConfig` (multer interceptor, checks mime type at upload time) and `DocumentService.extractText()` (checks size and mime type before processing).
- The model is currently hardcoded to `claude-haiku-4-5-20251001` in `anthropic-models.ts`.
- Swagger docs are served at `/docs`.

## Code Style & Conventions

- **No `any` type** — Never use `any`. Define custom types/interfaces instead.
- **Avoid magic strings** — Use constants for repeated or meaningful string values, but don't over-abstract single-use strings for no reason.
- **Component declarations** — React components must be declared with `export default function ComponentName()` syntax, not `const ComponentName = () =>`.
- **No FormData in server actions** — Never use `FormData`. Always use typed interfaces (preferably `interface` for DTOs, `type` for unions). Client forms use `useState` + `onSubmit` with `e.preventDefault()`.
- **One component per file** — Never define two components in the same file. Extract subcomponents to their own files.
- **Reuse components** — Always scan the codebase for existing components before creating new ones. Reuse shared components (e.g., `LogoLink`, `AuthButtons`) across pages. Never duplicate UI code.
- **No inline success/error messages on auth pages** — Never render a success or error message component inline. Just `toast.success()` or `toast.error()` and redirect. Error rendering is only for forms inside dialogs/modals with zod + shadcn form controller.
- **No consts inside components** — Move constants to a dedicated `consts.ts` file in the component's folder, or to `lib/constants.ts` for shared values.
- **Don't duplicate Supabase validation** — Supabase enforces password length, email format, etc. Don't add redundant client-side validators like `minLength` for passwords.
- **Remove Vercel UI comments** — Don't leave `{/* <ComponentName> */}` section comments from code generation.
- **Always run prettier** — Run prettier after editing files and before creating PRs. CI must include a prettier check step.
- **Default to server components** — Components are server components by default. Only add `"use client"` when the component needs hooks, event handlers, or browser APIs. Never fetch data client-side unless absolutely necessary (performance or real-time requirements).
- **Never fetch user client-side** — Always fetch user with `supabase.auth.getUser()` in server components and pass as props. Client-side fetching causes UI flash. Never use `getSession()` server-side — it's deprecated and doesn't validate the JWT.
- **Graceful error handling with `error.tsx`** — Never let the UI crash. Use Next.js `error.tsx` error boundaries to catch unexpected errors and show a user-friendly fallback. Every route group that fetches data must have an `error.tsx`.
- **Never expose raw errors to users** — All user-facing error messages must come from constants in `app/messages.ts`. Never display `err.message`, HTTP status codes, or stack traces. Use try/catch in all async client-side handlers with toast of a friendly constant.
- **Never hardcode messages** — All user-facing strings (error messages, success messages) must be exported from a constants file (`app/messages.ts` for web, feature-specific `.constants.ts` for API). Never inline string literals for messages.
- **Main buttons need background** — Primary action buttons (e.g., Dashboard, Get API Key) should use `variant="outline"` or `variant="default"`, not `variant="ghost"`. Ghost buttons are for secondary/tertiary actions only.
- **Run `npm audit`** — Always run `npm audit --omit=dev` after installing dependencies and before PRs. Zero production vulnerabilities is the target. Dev-only vulnerabilities are acceptable. Fix with `npm audit fix` (never `--force`). If a fix isn't available, use `overrides` in `package.json` to pin a safe version.
- **No placeholder links** — Every `href` must point to a real destination. Never use `href="#"`. If a page doesn't exist yet, either create it or remove the link.
- **CI must pass before review** — Always verify the CI pipeline passes (format, lint, test, build) before marking a PR as ready for review. Fix any failures before notifying the reviewer.
- **Always commit and push CLAUDE.md changes** — Whenever CLAUDE.md is modified, commit and push it immediately. Don't leave CLAUDE.md changes uncommitted.
- **Keep the repo clean** — Before every commit, audit `git status` for untracked files that don't belong (build artifacts, IDE state, agent state, local caches, language version pins, virtualenvs, etc.). Either delete them or add a matching pattern to `.gitignore`. Never let unneeded files reach the repo. Run `git ls-files | grep -E "egg-info|__pycache__|\\.log$|\\.venv|coverage"` periodically to catch tracked junk that should be ignored.

## Frontend Architecture

### Authentication (Supabase + Next.js)

Cookie-based auth using `@supabase/ssr`. Three client files:

- `lib/supabase/server.ts` — Server client (Server Components, Server Actions, Route Handlers)
- `lib/supabase/client.ts` — Browser client (Client Components)
- `lib/supabase/proxy.ts` — Proxy client (token refresh, route protection)

Proxy (`proxy.ts`, renamed from `middleware.ts` in Next.js 16) runs on every request, calls `getUser()` to refresh tokens, and handles route protection via blacklist/whitelist. **The file must be `proxy.ts` (not `middleware.ts`) and the export must be `export function proxy()` (not `middleware`).** Using the old convention causes the proxy to silently not run.

**Supabase auth methods:**

- **`getSession()`** — DEPRECATED for server-side use. Does not validate JWT. Only acceptable on client for reading cached state.
- **`getUser()`** — Hits auth server, most secure. Use in server actions, server components, and proxy.
- **`getClaims()`** — Validates JWT signature locally (fast). Acceptable in proxy for speed, but doesn't detect server-side logouts.

### Auth Flow

- **After signup**: toast success ("Check email"), `redirect(HOME_ENDPOINT)` — NOT login, NOT dashboard
- **After login**: `window.location.replace(DASHBOARD_ENDPOINT)` — full reload needed to pick up session cookies
- **After email confirmation** (`/auth/callback`): `redirect(DASHBOARD_ENDPOINT)` via `verifyOtp()`
- **After password reset**: `redirect(LOGIN_ENDPOINT)`

### Redirect Rules

- **`redirect()`** (Next.js) — Default for all navigation. Works in Server Components, Server Actions, and Client Components.
- **`window.location.replace()`** — Only for post-login redirect to dashboard. Full page reload ensures middleware picks up new session cookies. Never use for other redirects.
- **`NextResponse.redirect()`** — Only in proxy for route protection.
- **Avoid infinite redirects** — Separate blacklisted (protected) and whitelisted (auth-only) routes in proxy. Landing page `/` is neither.

### Server Actions

- Every action file starts with `"use server"`
- Actions return `Promise<ActionResult>` for mutations (caller toasts the result)
- Data-fetching functions in Server Components throw on failure (error boundary catches)
- Auth failures redirect to login; authorization failures call `forbidden()`
- Use `headers()` from `next/headers` to get origin server-side — never pass origin from client

### Client vs Server Components

- **Server Components** (default): Pages that fetch data, layouts that check auth
- **Client Components** (`"use client"`): Forms with state, dialogs, anything using hooks
- Pattern: Server Component fetches data → passes as props to Client Component

### Form Design (react-hook-form + zod + shadcn Field)

- **Schema** in `{feature}/schema.ts` with zod, referencing constants from `{feature}/consts.ts`
- **Type** inferred: `type FormSchema = z.infer<typeof schema>`
- **Form component** receives `onSubmit` callback + `setIsSubmitting` from parent dialog
- Uses shadcn `Field`, `FieldGroup`, `FieldSet`, `FieldLabel`, `FieldError`, `FieldDescription`
- Form has an `id` attribute; submit button in dialog footer references it via `form="form-id"`

### Dialog Patterns

- **Create dialogs** own their trigger (`DialogTrigger` inside the dialog component)
- **Edit dialogs** are controlled (parent passes `isOpen` + `setIsOpen` + entity data)
- **Delete dialogs** use `AlertDialog`, `e.preventDefault()` on action to prevent auto-close
- All dialogs: `disabled={isSubmitting}` on cancel + submit, `<Spinner />` during loading

### Constants Organization

- `lib/constants.ts` — Route endpoints, shared config
- `app/messages.ts` — User-facing success/error messages
- `{feature}/consts.ts` — Feature-specific: validation bounds, channel names, query keys
- No magic numbers or strings anywhere

### Multi-tab Experience

Use `useBroadcastChannel<T>(channelName)` hook for multi-tab data sync on CRUD operations. Skip for ephemeral state. Channel names are constants in feature `consts.ts`.

### Real-Time Dashboard Updates

The dashboard usage card updates in real-time via Supabase Realtime. The `usage_logs` table is added to the `supabase_realtime` publication, and the `useUsageRealtime` hook subscribes to INSERT/DELETE events filtered by `user_id`. RLS ensures per-user filtering. When adding new real-time features, follow this pattern: SSR fetches initial data → pass to client component → hook subscribes to Realtime changes and adjusts local state optimistically.

## Pricing Model — Pay-First, Zero-Risk

**No free API requests. Ever.** Every request that hits the AI model must be pre-paid. This is non-negotiable.

### Pricing Tiers

| Tier         | Price       | Requests | Rate Limit | Overage                            |
| ------------ | ----------- | -------- | ---------- | ---------------------------------- |
| Starter Pack | $5 one-time | 50       | 10/min     | Hard cap — upgrade to subscription |
| Starter      | $29/mo      | 500/mo   | 30/min     | $0.08/req                          |
| Pro          | $79/mo      | 2,000/mo | 60/min     | $0.06/req                          |
| Business     | $199/mo     | 6,000/mo | 120/min    | $0.05/req                          |

### Signup Flow

- Users can create an account for free (email + password via Supabase)
- Dashboard is accessible but **no API key is generated until they purchase the $5 starter pack**
- Zero API requests without payment — the API key is gated behind payment
- This follows the Twilio/OpenAI pattern: free account, pay to unlock

### Why No Free Tier

- AI cost per request: $0.012-$0.031 (Claude Haiku)
- Free tiers on AI-powered APIs are a financial black hole
- 8,000 free users × 20 requests × $0.031 = $4,960 loss
- Bots, scrapers, competitors, students — all burn tokens, never convert
- Google Gemini had to cut their free tier 50-80% due to abuse
- The $5 starter pack is the "free trial" — cheap enough for serious developers, expensive enough to filter out everyone else

### Overage Billing — Wallet/Credits Model

Overage is billed via a **prepaid wallet**, not end-of-cycle invoicing. This eliminates the risk of fronting AI costs for overage requests that may never be paid.

- User tops up a wallet/balance (like OpenAI, Twilio)
- Each overage request deducts from the balance in real-time
- When balance hits $0, overage requests are blocked
- Never allow overage without prepaid funds
- Starter Pack has no overage — hard cap at 50 requests
- Implementation deferred until payment processor is chosen

### Unit Economics

- Starter Pack: $5 - $0.75 (processor) - $0.75 (AI) = **$3.50 profit (70%)**
- Starter $29/mo: $27.05 net - $6.00 AI = **$21.05 profit (76%)**
- Pro $79/mo: $74.55 net - $24.00 AI = **$50.55 profit (67%)**
- Business $199/mo: $188.55 net - $72.00 AI = **$116.55 profit (62%)**

## Security & Profitability

Every API plan tier **must** be profitable. Non-negotiable requirements:

- **Pay-first model** — No API requests without payment. API keys are only generated after purchasing at minimum the $5 starter pack.
- **Plan gating** — All API endpoints must enforce the user's plan tier. No unauthenticated or ungated access to AI-powered routes.
- **Rate limiting** — Per-user rate limits must be enforced at every tier.
- **Token enforcement** — Track and cap AI token usage per user per billing period. Hard-cut when limits are reached.
- **Cost analysis** — Before setting or adjusting any tier's limits, calculate the exact per-request AI cost (model input + output tokens) and ensure the tier's pricing covers it with margin.
- **Database** — This project uses **Supabase**. The free tier supports up to 50k members — always verify current Supabase limits before relying on this number.
- **No abusive usage** — There must be zero risk of unprofitable AI usage. Every path that calls Claude must pass through plan gating, rate limiting, and token tracking.

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Cheetah-Res** is an AI-powered resume analysis platform. It's an npm workspaces monorepo with two apps:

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
```

### Web (`apps/web`)

```bash
npm run dev:web          # Start Next.js dev server
npm run build:web        # Build web
cd apps/web && npm run lint          # Lint web
```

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

Pure marketing landing page with no API calls. Uses the App Router (`app/`), shadcn/ui components (Radix UI + Tailwind), and `@vercel/analytics`. All page sections are standalone components in `components/`: `Header`, `Hero`, `Features`, `HowItWorks`, `CodeExample`, `Pricing`, `FAQ`, `Footer`.

The `CodeExample` component likely contains API usage examples — update it when the API URL or auth scheme changes.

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

## Security & Profitability

Every API plan tier **must** be profitable. Non-negotiable requirements:

- **Plan gating** — All API endpoints must enforce the user's plan tier. No unauthenticated or ungated access to AI-powered routes.
- **Rate limiting** — Per-user rate limits must be enforced at every tier (including free).
- **Token enforcement** — Track and cap AI token usage per user per billing period. Hard-cut when limits are reached.
- **Cost analysis** — Before setting or adjusting any tier's limits, calculate the exact per-request AI cost (model input + output tokens) and ensure the tier's pricing covers it with margin. The free tier must be capped tightly enough that total free-tier usage stays profitable even at maximum adoption.
- **Database** — This project uses **Supabase**. The free tier supports up to 50k members — always verify current Supabase limits before relying on this number.
- **No abusive usage** — There must be zero risk of unprofitable AI usage. Every path that calls Claude must pass through plan gating, rate limiting, and token tracking.

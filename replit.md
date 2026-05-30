# BountyAI

A bug bounty assistant tool that uses AI with top bug hunter methodology to analyze command outputs, detect vulnerabilities, and generate professional reports for HackerOne and BugCrowd.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/bug-bounty run dev` — run the frontend
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` — Replit-managed OpenAI (set via setupReplitAIIntegrations)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, shadcn/ui, wouter, TanStack Query
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- AI: OpenAI gpt-5 via Replit AI Integrations
- Validation: Zod, drizzle-zod
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for all API contracts
- `lib/db/src/schema/` — Drizzle ORM table definitions (sessions, commands, findings, reports)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/bug-bounty/src/pages/` — React page components
- `artifacts/bug-bounty/src/components/` — Shared UI components
- `lib/api-client-react/src/generated/` — Generated React Query hooks (do not edit)
- `lib/api-zod/src/generated/` — Generated Zod schemas (do not edit)

## Architecture decisions

- AI analysis uses `gpt-5` with structured JSON output (`response_format: json_object`) for consistent vulnerability parsing
- When AI detects a confirmed bug, it auto-creates a Finding in the DB so users don't have to do it manually
- Reports are generated with platform-specific prompts (HackerOne vs BugCrowd have different section formats)
- `zod/v4` cannot be resolved by esbuild bundler — server routes must use `import { z } from "zod"` (not `zod/v4`)
- Command output is capped at 8000 chars when sent to AI to avoid token limits

## Product

- **Sessions**: Organize bug hunting by target — create a session for each program/domain
- **Command Analysis**: Paste any tool output (nmap, ffuf, sqlmap, etc.) — AI analyzes it using top bug hunter methodology and detects vulnerabilities
- **Findings**: Auto-created when AI detects bugs; can also be added manually. Tracked per session with severity and type
- **Reports**: One-click AI-generated reports in HackerOne or BugCrowd format, ready to paste into submission forms

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- `zod/v4` subpath fails in esbuild — always use `import { z } from "zod"` in api-server routes
- After any OpenAPI spec change, run codegen before touching generated hook names
- Run `pnpm --filter @workspace/db run push` after schema changes in `lib/db/src/schema/`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details

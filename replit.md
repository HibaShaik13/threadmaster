# Workspace

## Overview

pnpm workspace monorepo using TypeScript. The project now includes ThreadMaster, a full-stack React/Vite web app for learning, visualizing, executing, and analyzing operating-system threading concepts.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Frontend**: React + Vite + Tailwind CSS
- **Database**: PostgreSQL + Drizzle ORM available, not currently required by ThreadMaster
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle) for API, Vite for web artifacts

## Artifacts

- `artifacts/api-server` — shared Express API server served at `/api`
- `artifacts/threadmaster` — ThreadMaster web app served at `/`
- `artifacts/mockup-sandbox` — canvas/mockup preview sandbox served at `/__mockup`

## ThreadMaster Features

- Landing page with a central “Learn Threads More Efficiently” call-to-action
- Responsive dashboard with learning hub, simulation, compiler, analyzer, and Study Buddy sections
- Learning hub content served from `/api/threadmaster/topics`
- Interactive code samples served from `/api/threadmaster/samples`
- Compiler endpoint at `/api/threadmaster/compiler/run`, using the external Piston execution API with an explicit static fallback if unavailable
- Code analyzer endpoint at `/api/threadmaster/analyzer/analyze` for race, synchronization, join, and deadlock hints
- Study Buddy endpoint at `/api/threadmaster/chat`, limited to OS/threading topics with deterministic fallback responses
- Worker-thread telemetry endpoint at `/api/threadmaster/thread-tasks` demonstrating parallel backend work with Node worker threads

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/threadmaster run dev` — run ThreadMaster locally

## Notes

- The OpenAPI contract is in `lib/api-spec/openapi.yaml`; rerun codegen after any API contract change.
- ThreadMaster frontend imports generated hooks from `@workspace/api-client-react`.
- Server route handlers validate inputs and outputs using generated `@workspace/api-zod` schemas.
- The app is deployable as a static React/Vite frontend plus the shared API server.

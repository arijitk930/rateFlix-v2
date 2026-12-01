# RateFlix

A social movie-rating platform: discover movies, rate and review them, keep a watchlist,
follow friends and see what the community thinks.

> **Status:** v3 rebuild in progress on the `v3` branch. The original Vite app lives in `legacy/` for reference until the port is done.

## Stack

| Layer    | Tech                                                                                         |
| -------- | -------------------------------------------------------------------------------------------- |
| Web      | Next.js 16 (App Router, Cache Components), TanStack Query, shadcn/ui, Tailwind v4            |
| API      | Express 5, Zod 4, Prisma 7, JWT auth (access + rotating refresh tokens)                      |
| Data     | Neon Postgres, Cloudinary (images), TMDB (movie metadata)                                    |
| Services | Resend (email), Groq (AI review summaries and natural-language discovery)                    |
| Tooling  | pnpm workspaces, TypeScript, Vitest, Supertest, Playwright, ESLint, Prettier, GitHub Actions |

## Repository layout

```
apps/
  api/        Express API  (http://localhost:4000/api)
  web/        Next.js app  (http://localhost:3000) — proxies /api/* to the API
packages/
  shared/     Zod schemas and types shared by web and api
legacy/       The original v2 Vite app (to be removed)
```

## Getting started

Requirements: Node 22+, pnpm 10+.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env    # add your TMDB_API_KEY
cp apps/web/.env.example apps/web/.env.local
pnpm dev                                  # runs api + web in parallel
```

## API

All routes are under `/api`. Errors always look like `{ "error": { "code", "message", "details?" } }`.

| Route                     | Description                                                         |
| ------------------------- | ------------------------------------------------------------------- |
| `GET /health`             | Liveness check                                                      |
| `GET /movies/lists/:kind` | `popular` · `top_rated` · `upcoming` · `trending` (`?page=`)        |
| `GET /movies/:id`         | Details + cast + directors + best trailer, in one TMDB round-trip   |
| `GET /movies/trailers`    | Trailers for today's trending movies (built and cached server-side) |
| `GET /search?q=&page=`    | Title search                                                        |
| `GET /discover`           | `?genre=&year=&sort=popularity\|rating\|latest&page=`               |
| `GET /genres`             | Genre list                                                          |

TMDB is only ever called by the API, through a fixed set of endpoints. The key never reaches the
browser. Responses are mapped to the shared DTOs and cached in memory per endpoint (15 min – 24 h),
and concurrent identical requests share a single upstream call.

## Scripts

| Command          | What it does                    |
| ---------------- | ------------------------------- |
| `pnpm dev`       | Start API and web in watch mode |
| `pnpm build`     | Build every package             |
| `pnpm test`      | Run all test suites             |
| `pnpm lint`      | ESLint across the workspace     |
| `pnpm typecheck` | TypeScript across the workspace |
| `pnpm format`    | Prettier                        |

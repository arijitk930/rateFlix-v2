# RateFlix

A social movie-rating platform: discover movies, rate and review them, keep a watchlist,
follow friends and see what the community thinks.

**Every feature in plain language: [docs/FEATURES.md](docs/FEATURES.md).**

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
| `GET /health/db`          | Readiness check (queries Postgres)                                  |
| `GET /movies/lists/:kind` | `popular` · `top_rated` · `upcoming` · `trending` (`?page=`)        |
| `GET /movies/:id`         | Details + cast + directors + best trailer, in one TMDB round-trip   |
| `GET /movies/trailers`    | Trailers for today's trending movies (built and cached server-side) |
| `GET /search?q=&page=`    | Title search                                                        |
| `GET /discover`           | `?genre=&year=&sort=popularity\|rating\|latest&page=`               |
| `GET /genres`             | Genre list                                                          |

**Auth** (`/auth/*`): `register`, `login`, `refresh`, `logout`, `logout-all`, `me`,
`username-available`, `verify-email`, `resend-verification`, `forgot-password`, `reset-password`,
`change-password`.
**Users**: `GET /users/:username` (public profile), `PATCH /me`, `POST|DELETE /me/avatar`.

**Social** (lists use cursor pagination: `?cursor=&limit=`):

| Route                                                              | Description                                               |
| ------------------------------------------------------------------ | --------------------------------------------------------- |
| `PUT / DELETE /movies/:id/rating`                                  | Rate 1–10 (optional `watchedOn`); returns community score |
| `GET / POST /movies/:id/reviews`                                   | Reviews (`?sort=recent\|top`); one review per user        |
| `PATCH / DELETE /reviews/:id`, `POST / DELETE …/like`              | Edit or delete your own review, and like others' reviews  |
| `GET /reviews/recent`                                              | Latest reviews across the site                            |
| `GET /me/movies/:id`, `GET /me/movies?ids=`                        | Your rating, review and watchlist state (one or many)     |
| `GET /me/watchlist`, `PUT / DELETE /me/watchlist/:id`              | Watchlist                                                 |
| `GET /me/recommendations`                                          | Picks based on your top-rated movies                      |
| `POST /me/import-local`                                            | One-time import of v2 localStorage data                   |
| `POST / DELETE /users/:username/follow`, `GET /feed`               | Follow people and see their activity                      |
| `GET /users/:username/{ratings,reviews,followers,following,stats}` | Profile tabs and chart data                               |

**AI** (Groq; optional, everything degrades gracefully without `GROQ_API_KEY`):

| Route                        | Description                                                                     |
| ---------------------------- | ------------------------------------------------------------------------------- |
| `GET /movies/:id/ai-summary` | What reviewers think, from up to 40 top reviews (spoiler-flagged ones excluded) |
| `POST /ai/discover`          | "Cosy 90s rom-coms" or "like Inception" → filters → real TMDB results           |
| `POST /ai/spoiler-check`     | Suggests the spoiler flag while writing a review (advisory only)                |

The model only ever produces validated JSON. It interprets requests and summarises text, but every
film shown comes from TMDB, so it can't invent titles. Reviews are passed as data, never as
instructions. Summaries are stored and only regenerated once enough new reviews arrive.

**Community score.** Every rating or review write recomputes the movie's stats from source rows,
in the same transaction and under a per-movie Postgres advisory lock. Concurrent ratings can't
drift the score. Movies get a local snapshot (title, poster, year, genres) the first time anyone
interacts with them, so profiles, feeds and watchlists render without calling TMDB.

**Demo data.** `pnpm --filter @rateflix/api db:seed` creates six demo users
(`maya_reels@demo.rateflix.app` / `rateflix-demo`, …) with ratings, reviews, likes and follows on
real TMDB movies. It is deterministic and idempotent, and it only ever touches `@demo.rateflix.app`
accounts.

TMDB is only ever called by the API, through a fixed set of endpoints. The key never reaches the
browser. Responses are mapped to the shared DTOs and cached in memory per endpoint (15 min – 24 h),
and concurrent identical requests share a single upstream call.

### How auth works

- **Passwords** are hashed with bcrypt. Login errors are identical for unknown emails and wrong
  passwords, and unknown emails still run a bcrypt comparison, so neither the message nor the
  timing reveals which accounts exist.
- **Access token**: a 15-minute JWT in an `httpOnly`, `SameSite=Lax` cookie. Expired tokens return
  `TOKEN_EXPIRED` so the client refreshes silently.
- **Refresh token**: random and single-use, stored only as a SHA-256 hash, and rotated on every
  refresh. Replaying a rotated token after a 10 s grace window (which allows for two tabs refreshing
  at once) revokes every session from that login.
- **Email links** (verify, reset) are single-use and hashed, and expire after 24 h and 1 h
  respectively. A password reset or change signs out other devices.
- **CSRF**: on top of `SameSite=Lax` cookies, state-changing requests from foreign origins are
  rejected.
- **Email is optional, so the project runs at zero cost.** Nothing in the app requires a confirmed
  address. Without `RESEND_API_KEY`, emails are printed to the API console. With a Resend key but
  no verified domain, Resend's sandbox sender (`onboarding@resend.dev`) only delivers to the
  account owner's address. In that case sign-up still works and reports `emailSent: false` (so the
  UI doesn't claim an email went out), "resend confirmation" returns a clear 503, and
  "forgot password" answers exactly as it does for unknown accounts, so a failed send can't be used
  to discover who has an account. The seeded demo accounts are pre-verified. To email anyone, verify
  a domain in Resend and set `EMAIL_FROM`.

### Tests

`pnpm test` runs unit and route tests everywhere. The DB integration suites (auth, users) run
against a dedicated Neon `test` branch when `TEST_DATABASE_URL` is set, and are skipped otherwise.
The test helpers refuse to truncate any database other than that one.

## Web app

**Design: "the screening room".** A velvet-dark theatre (plus a light "matinee" theme), set in one
typeface, Bricolage Grotesque, condensed for credits-style headlines. The only loud colour is the
**score spectrum**: every rating from 1 to 10 has its own colour, from cool to warm, and that colour
only ever means a score. The light-theme colours were checked to keep 3:1 contrast.

**Motion.** Three deliberate moments: the home hero's slow drift and staggered credits, posters that
morph into the movie page (React `<ViewTransition>`), and the rating scale filling with spring physics.
Everything else responds to what you do, and `prefers-reduced-motion` turns animation off.

**Rendering.** Next.js 16 with Cache Components:

- Public data (movies, profiles, reviews) comes from cached server functions
  (`"use cache"` + `cacheLife` + `cacheTag`), so pages prerender into a static shell.
- Movie and profile pages are partially prerendered: the shell is instant and the content streams in.
- Personal data (your rating, watchlist, feed) is fetched in the browser with React Query.
- After a write, a server action calls `updateTag` so the page shows your change straight away.
- `proxy.ts` refreshes an expiring session before render and guards the signed-in pages.

| Route                                                                         | What's there                                                    |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `/`                                                                           | Trending hero, personal picks, shelves, community, trailers     |
| `/browse`                                                                     | Genre, year and sort filters (kept in the URL), infinite scroll |
| `/search`, ⌘K                                                                 | Title search                                                    |
| `/movie/[id]`                                                                 | Scores, your rating, watchlist, review editor, cast, reviews    |
| `/u/[username]`                                                               | Profile, stats charts, ratings and reviews                      |
| `/watchlist`, `/feed`, `/settings`                                            | Signed-in pages                                                 |
| `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` | Accounts                                                        |

## Deployment (free tier)

- **API → Render.** Create a Blueprint from [render.yaml](render.yaml) and fill in the secrets it lists
  (`DATABASE_URL`, `DIRECT_URL`, `TMDB_API_KEY`, `JWT_ACCESS_SECRET`, `APP_URL`, `WEB_ORIGIN`, plus the
  optional Cloudinary, Groq and Resend values). Free services sleep after ~15 minutes idle, so ping
  `/api/health` every 10 minutes from an uptime monitor to keep the first visit fast.
- **Web → Vercel.** Root directory `apps/web`. Set `API_URL` (the Render URL) **before the first build**,
  because the `/api/*` rewrite is fixed at build time, and `NEXT_PUBLIC_SITE_URL` (the Vercel URL).
- **Migrations.** Run `pnpm --filter @rateflix/api db:deploy` against the Neon database whenever the
  schema changes.

## Scripts

| Command          | What it does                    |
| ---------------- | ------------------------------- |
| `pnpm dev`       | Start API and web in watch mode |
| `pnpm build`     | Build every package             |
| `pnpm test`      | Run all test suites             |
| `pnpm lint`      | ESLint across the workspace     |
| `pnpm typecheck` | TypeScript across the workspace |
| `pnpm format`    | Prettier                        |

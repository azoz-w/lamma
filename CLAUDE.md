# Lamma

Read `docs/ARCHITECTURE.md` before changing anything; it is the source of truth for stack, data
model, routes and product rules. UI reference screens are in `docs/mockup/`.

- Package manager: pnpm. Check work with `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
- Deploy: `pnpm vercel-build` (migrate on Vercel production only, then build); see `docs/DEPLOY.md`. Env vars are validated at server start in production (`src/lib/env.ts`); `DIRECT_URL` is required (same as `DATABASE_URL` locally).
- Local database: `scripts/dev-db.sh` (starts Postgres in `.data/pg`), then `pnpm prisma migrate dev`. On Windows use Docker instead: `docker run -d --name lamma-pg -e POSTGRES_HOST_AUTH_METHOD=trust -e POSTGRES_DB=lamma -p 5432:5432 postgres:16`. Where pnpm is only reachable through corepack, prefix commands with `corepack` (`corepack pnpm e2e`).
- End-to-end: `pnpm e2e` (Playwright, Chromium; `pnpm exec playwright install chromium` once). It starts `next dev` on port 3400 against a migrated local database (refuses a non-local `DATABASE_URL`); it keeps existing data and only clears login rate-limit hits. Tests live in `e2e/`; CI runs the same checks (`.github/workflows/ci.yml`).
- Arabic UI strings live in `src/lib/strings/ar.ts`; never hard-code copy in components.
- Authorisation checks live in `src/lib/authz.ts`.
- Never commit secrets, `.env`, `.data/`, or the Thmanyah font files (`public/fonts/thmanyah/`).
- Keep changes small and focused; don't add dependencies the architecture doc doesn't call for
  without a clear reason.

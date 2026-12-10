# Lamma

Read `docs/ARCHITECTURE.md` before changing anything; it is the source of truth for stack, data
model, routes and product rules. UI reference screens are in `docs/mockup/`.

- Package manager: pnpm. Check work with `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
- Local database: `scripts/dev-db.sh` (starts Postgres in `.data/pg`), then `pnpm prisma migrate dev`.
- Arabic UI strings live in `src/lib/strings/ar.ts`; never hard-code copy in components.
- Authorisation checks live in `src/lib/authz.ts`.
- Never commit secrets, `.env`, `.data/`, or the Thmanyah font files (`public/fonts/thmanyah/`).
- Keep changes small and focused; don't add dependencies the architecture doc doesn't call for
  without a clear reason.

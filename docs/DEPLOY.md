# Deploying Lamma (Vercel + Neon + Cloudflare R2 + Twilio)

Free-tier setup. Total time: about 45 minutes. You will copy several secrets; keep them in a
password manager, never in git or chat.

> **Vercel Hobby is for non-commercial use only.** If Lamma starts charging money, move to Vercel Pro.

Before starting: the code must be on GitHub (`azoz-w/lamma`). Deploy the branch you want live
(normally `main`; until it is merged, `claude/deploy-config` or `claude/mvp` works the same way).

## 1. Neon (database)

1. Sign up at neon.com, create a project. Region: **Europe (Frankfurt)**. Postgres 16 or newer.
2. Open **Connect** in the dashboard. Copy two connection strings:
   - **Pooled** (turn "Connection pooling" ON; the host contains `-pooler`) -> `DATABASE_URL`
   - **Direct** (turn pooling OFF) -> `DIRECT_URL`
   Both end in `?sslmode=require`. Keep that.

## 2. Cloudflare R2 (photo storage)

1. Cloudflare dashboard -> **R2 Object Storage** -> create bucket `lamma-photos` (keep it **private**; do not enable the public URL).
2. Note your **Account ID** (R2 overview page). Endpoint: `https://<accountid>.r2.cloudflarestorage.com`.
3. **Manage R2 API Tokens** -> create token: permission **Object Read & Write**, scope **only the bucket `lamma-photos`**. Copy the **Access Key ID** and **Secret Access Key** (shown once).
4. CORS and lifecycle rules: follow `docs/R2.md`. Browsers upload straight to R2, so CORS must allow your Vercel URL.

> Cheaper alternative: `OTP_PROVIDER=meta` sends codes over WhatsApp Cloud API; see `docs/WHATSAPP.md`. Twilio is then optional (SMS fallback).

## 3. Twilio Verify (login codes)

1. Sign up at twilio.com. **Verify** -> **Services** -> create a service (name "Lamma"). Copy the **Service SID** (`VA...`).
2. Account SID (`AC...`) and Auth Token are on the Twilio Console home page.
3. SMS works out of the box. WhatsApp needs a WhatsApp sender enabled for Verify (Verify -> Service -> Channels) and may require Meta business approval.
4. **Trial account limits:** codes can only be sent to phone numbers you have verified in Twilio (Console -> Phone Numbers -> Verified Caller IDs), and trial messages are prefixed with a trial notice. Upgrade the account (add a few dollars) before inviting real guests. Saudi numbers also need SMS geo-permissions enabled (Messaging -> Settings -> Geo permissions).

## 4. Vercel

1. vercel.com -> **Add New -> Project** -> import GitHub repo `azoz-w/lamma` (give Vercel access to it).
2. Framework: Next.js (auto). Leave build/install commands empty: `vercel.json` sets the build to `pnpm vercel-build`, which runs `prisma migrate deploy` **only on production deploys** and then `next build`. Preview deploys skip migrations.
3. Production branch: Settings -> Git -> **Production Branch**. Set it to the branch you chose above.
4. Add the environment variables below (Settings -> Environment Variables) **before** the first deploy, for the Production environment.
5. Deploy. Production deploys fail fast with a readable list if a variable is missing (see Troubleshooting).

If you use Preview deployments, give them a separate Neon branch/database; never point them at production data.

### Environment variables

| Name | Example | Where to get it | Secret? |
| --- | --- | --- | --- |
| `DATABASE_URL` | `postgresql://user:pw@ep-xxx-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require` | Neon, pooled string | yes |
| `DIRECT_URL` | `postgresql://user:pw@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require` | Neon, direct string | yes |
| `SESSION_SECRET` | 44 random characters | `openssl rand -base64 32` (min 32 chars) | yes |
| `CRON_SECRET` | 44 random characters | `openssl rand -base64 32` (min 16 chars) | yes |
| `OTP_PROVIDER` | `twilio` | fixed value | no |
| `TWILIO_ACCOUNT_SID` | `ACxxxxxxxx...` | Twilio Console home | no |
| `TWILIO_AUTH_TOKEN` | `xxxxxxxx` | Twilio Console home | yes |
| `TWILIO_VERIFY_SERVICE_SID` | `VAxxxxxxxx...` | Twilio Verify service | no |
| `STORAGE_DRIVER` | `s3` | fixed value | no |
| `S3_ENDPOINT` | `https://<accountid>.r2.cloudflarestorage.com` | R2 overview | no |
| `S3_BUCKET` | `lamma-photos` | R2 bucket name | no |
| `S3_REGION` | `auto` | fixed value for R2 | no |
| `S3_ACCESS_KEY_ID` | `xxxxxxxx` | R2 API token | yes |
| `S3_SECRET_ACCESS_KEY` | `xxxxxxxx` | R2 API token | yes |
| `NEXT_PUBLIC_STORAGE_ORIGIN` | `https://<accountid>.r2.cloudflarestorage.com` | same as `S3_ENDPOINT` (origin only, no path); allows browser uploads in the CSP | no |

Optional variables:

| Name | Example | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | `https://lamma-gilt.vercel.app` | Base URL for link previews (`metadataBase`) and robots; falls back to Vercel's `VERCEL_PROJECT_PRODUCTION_URL`. Baked in at build time. |
| `ADMIN_PHONES` | `0500000001,0500000002` | Phones (any Saudi format) allowed into `/admin`; everyone else gets a 404. Unset = nobody. |
| `SUPPORT_WHATSAPP` | `966500000000` | Digits only; shows a "تواصلي معنا" wa.me link on the landing, invite and privacy pages. Hidden if unset. |
| `SUPPORT_EMAIL` | `help@example.com` | Contact email in the privacy policy; the line is hidden if unset. |

`NEXT_PUBLIC_*` values are baked in at build time; changing it needs a redeploy. Vercel's Cron sends `CRON_SECRET` automatically as `Authorization: Bearer ...`.

Generate secrets locally: `openssl rand -base64 32`.

## 5. First deploy

Push to the production branch (or click **Redeploy**). The build log should show `[vercel-build] production deploy: running prisma migrate deploy`, then the Next.js build. Your URL is `https://<project>.vercel.app`. Set the R2 CORS origin to that URL (see `docs/R2.md`).

## 6. Smoke test

- [ ] `https://<url>/api/health` returns `{"ok":true,"db":"up"}`
- [ ] Landing page loads in Arabic, RTL, fonts fine
- [ ] Sign in with your own (Twilio-verified) phone: the code arrives, `000000` is rejected
- [ ] Create a wedding, copy an invite link, open it in a private window, sign in as a guest
- [ ] Upload a photo as a guest; bride sees it in review, approves, shares it with a group
- [ ] Guest sees the watermarked photo; bride's share page shows the view count and viewer name
- [ ] Bride downloads the zip of originals
- [ ] "تسجيل الخروج" on guest pages signs out
- [ ] Vercel -> project -> Settings -> Cron Jobs shows `/api/cron/daily`; click **Run** and check the log for a 200

## Notes and troubleshooting

- **Daily cron** (`vercel.json`, 03:17 UTC): deletes revoked or idle sessions, rate-limit rows older than 2 days, and (once that status exists) photos stuck in `UPLOADING` for over a day. Hobby allows daily crons only.
- **Function limits:** Hobby functions run at most 60 s (`vercel.json` sets this for API routes, where image processing happens) and request bodies are capped at 4.5 MB, so large photos must go straight to R2, not through a Vercel function.
- **`sharp`** is installed and bundled by Vercel automatically; nothing to configure.
- **Build fails with "Invalid environment configuration":** the message lists each missing variable by name; fix it in Vercel and redeploy.
- **Migrations:** commit new migrations in `prisma/migrations`; the next production deploy applies them.

## CI

`.github/workflows/ci.yml` runs on pushes to `main` and on pull requests: install (`--frozen-lockfile`), `prisma migrate deploy` against a Postgres 16 service, lint, typecheck, unit tests, build, then the Playwright e2e suite (console OTP, local storage; no real SMS or bucket). The pnpm version comes from `packageManager` in `package.json`, shared with Vercel and local. Dependency build scripts are allowed in `allowBuilds` in `pnpm-workspace.yaml` (pnpm 12). On failure the Playwright report is uploaded as an artifact.

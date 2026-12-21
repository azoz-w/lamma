# Lamma — MVP architecture

Lamma (لمّة) is a private wedding photo platform for Saudi women's weddings. One link is the
invitation, collects guests' photos (prep, party, after), and the bride decides who sees each photo.
The MVP is free: no payments, every wedding gets the same package.

UI reference: `docs/mockup/*.dc.html` — 13 phone screens (Arabic, RTL). Read the `<x-dc>` markup for
layout, copy and colours; ignore the `<script type="text/x-dc">` runtime. Match copy and look closely.

## Stack

- Next.js (App Router, latest stable) + TypeScript (strict) + Tailwind CSS v4, pnpm.
- PostgreSQL 16 via Prisma. Local dev: `scripts/dev-db.sh` starts a local Postgres (binaries in
  `/usr/lib/postgresql/16/bin`) with data in `.data/pg` (gitignored).
- Server Actions for mutations; Route Handlers only for file upload/download and image streaming.
- `sharp` for resizing + watermarking; `client-zip` builds the bride's zip in her browser; `heic-to` (WASM) converts HEIC in the browser when the browser can't decode it.
- `zod` for input validation. `vitest` for unit tests.

## Product rules (MVP)

- Arabic only, `dir="rtl"`, all UI strings in `src/lib/strings/ar.ts` (English later).
- Photos only (jpeg, png, webp, heic), max 25 MB each. Storage limit 5 GB per wedding; when full,
  uploads are refused with a clear message.
- Only the bride approves photos (no helpers yet). Nothing a guest uploads is visible to anyone but
  the bride until approved and shared.
- Sharing is per group. Shared photos are view-only (no download) and watermarked with the viewer's
  name + masked phone (e.g. `سارة · 050•••1234`). Every view is logged.
- Album expires 1 month after the wedding date (`albumExpiresAt`); after it, guests can't view.
  The bride keeps access to everything and can download all originals as a zip.
- Each group has its own invite link `/i/[inviteCode]`; a guest who opens it joins that group.

## Auth

- Phone number + one-time code, WhatsApp by default; SMS is only a fallback link ("لم يصلك الرمز؟").
- `OTP_PROVIDER` selects the provider (`src/lib/otp.ts`):
  - `meta` (cheapest): we generate the code ourselves (`OtpCode`: HMAC-SHA256 hash with
    `SESSION_SECRET`, 10 min expiry, max 5 attempts, single use; a new code invalidates earlier
    ones; rows pruned daily) and send it as a WhatsApp authentication template via the Cloud API
    (`WhatsAppCloudProvider`, see `docs/WHATSAPP.md`). SMS goes through Twilio Verify only if
    `TWILIO_*` is set; otherwise the SMS link is hidden.
  - `twilio`: Twilio Verify for both channels (the user's choice is the fallback link).
  - `console` (dev/test default): logs the code, accepts `000000` when `NODE_ENV !== 'production'`.
- Rate limits (`src/lib/rate-limit.ts`) apply to sending and verifying, per phone and per IP.
- Session: signed cookie (`SESSION_SECRET`) pointing at a `Session` row; sliding idle expiry of
  `SESSION_TTL_DAYS` (90, `src/lib/session-token.ts`), also used by the daily cron cleanup.
- Phones normalised to E.164 (`+9665XXXXXXXX`).
- Env: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` (+ optional `WHATSAPP_TEMPLATE`,
  `WHATSAPP_API_VERSION`) for `meta`; `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`,
  `TWILIO_VERIFY_SERVICE_SID` for `twilio` (or the SMS fallback). Never commit secrets;
  keep `.env.example` up to date.

## Storage

`src/lib/storage.ts` exposes `put`, `get`, `delete`, `size`, `presignPut(key, type, length, ttl)` and `presignGet(key, {downloadName, expiresSec})`. Photo bytes never pass through functions to/from the browser (Vercel's 4.5 MB limit): uploads are presigned PUTs to storage, downloads are presigned GETs. The local driver emulates presigning with HMAC tokens on the dev-only `/api/dev-storage/[...key]` route (404 in production). See `docs/R2.md`.
`STORAGE_DRIVER=local` (default) writes under `.data/uploads`; `STORAGE_DRIVER=s3` uses
`@aws-sdk/client-s3` with `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, keys (works with Google Cloud
Storage interop in the Dammam region for production). Originals are never public.

## Data model (Prisma)

- `User` id, phone (unique), name?, createdAt
- `Wedding` id, slug (unique, short random), brideId → User, brideName, date, time, venue, city,
  style (`classic|modern|soft`), color (`plum|gold|sage|navy`), albumExpiresAt,
  storageLimitBytes (default 5 GB), storageUsedBytes, createdAt
- `Group` id, weddingId, name, inviteCode (unique, short random), sortOrder
- `Membership` id, weddingId, userId, groupId, role (`BRIDE|GUEST`), rsvp (`PENDING|YES|NO`),
  unique(weddingId, userId)
- `Photo` id, weddingId, uploaderId, category (`PREP|PARTY|AFTER`), status
  (`UPLOADING|PENDING|APPROVED|REJECTED`; UPLOADING = reserved slot until the upload is completed), storageKey, displayKey?, thumbKey?, contentType, bytes, width, height, createdAt
- `PhotoShare` photoId, groupId (composite PK)
- `PhotoView` id, photoId, userId, viewedAt
- `Feedback` id, userId? → User (null when sent signed out), path (page it was sent from), text (≤ 2000), createdAt

New weddings get three groups by default: العائلة, الصديقات المقرّبات, كل الضيفات.

## Routes

| Route | Who | Mockup |
| --- | --- | --- |
| `/` | public landing; a signed-in bride of exactly one wedding (and no guest memberships) is redirected to `/w/[slug]`, any other signed-in user to `/me` | Start |
| `/login` | phone + code (supports `?next=`) | SignIn |
| `/new` → `/new/design` → `/new/groups` | bride creates a wedding (signed in) | Create, Design, Guests |
| `/i/[code]` | invitation for a group link; RSVP; join on sign-in | Main |
| `/i/[code]/upload` | guest uploads (signed in, member) | Upload |
| `/i/[code]/album` | guest views photos shared with her group | Album |
| `/me` | signed-in account: her weddings (bride), invitations (guest), new wedding, sign-out; default landing after login | — |
| `/feedback?from=<path>` | feedback form, signed in or out (rate-limited); read in `/admin` | — |
| `/w/[slug]` | bride dashboard | Bride |
| `/w/[slug]/guests` | guest list: filter by group, move to another group, remove (deletes her pending/uploading photos, frees quota; approved photos stay) | — |
| `/w/[slug]/review` | approve / delete pending photos | Approve |
| `/w/[slug]/share` | share approved photos with groups | Share |
| `/w/[slug]/keep` | after the wedding: download all, end album | Keep |
| `GET /api/photos/[id]/view[?size=thumb]` | watermarked display copy or thumbnail (member + shared + not expired, or bride) | — |
| `GET /api/photos/[id]/original` | bride only, 302 to a 5-minute presigned GET | — |
| `GET /api/w/[slug]/downloads` | bride only, approved photos as `{name, url}` for the browser-built zip | — |
| `POST /api/i/[code]/uploads` | guest: validate, reserve quota, return presigned PUT | — |
| `POST /api/i/[code]/uploads/[photoId]/complete` | guest: sanitise, create display + thumb, submit for review | — |

Every `/w/*` page and API checks the signed-in user is that wedding's bride. Every guest route checks
membership. Authorisation lives in `src/lib/authz.ts`, not scattered in pages.

## Look

Colours from the mockup: ground `#FBF7F2`, ink `#2B1B2A`, plum accent `#5B2A55`, soft plum
`#F3EAF1`, line `#EADFD3`, input line `#CDBFB2`, muted text `#6E5A6B` / `#4A3A48`, gold `#A8844F`,
success `#2F6B4F` on `#E6F0EA`, danger `#B3261E`. Mobile-first, max content width 480px, touch
targets ≥ 44px. Headings use kashida (ـ) as in the mockup.

Fonts: Thmanyah Sans (body) and Thmanyah Serif Display (headings). The font files are licensed and
must NOT be committed: `public/fonts/thmanyah/` is gitignored; `globals.css` declares `@font-face`
for `/fonts/thmanyah/thmanyahsans-{Regular,Medium,Bold}.woff2` and
`thmanyahserifdisplay-Bold.woff2`, falling back to IBM Plex Sans Arabic (Google Fonts via
`next/font/google`).

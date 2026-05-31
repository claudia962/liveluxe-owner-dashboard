# LiveLuxe — Owner Dashboard

A Next.js 14 owner portal for LiveLuxe (Melbourne short-stay management). Owners
sign in to see their property performance, bookings, financial statements,
request owner stays, and message the team. The LiveLuxe admin account can view
every owner and switch between them.

- **Framework:** Next.js 14 (App Router) · TypeScript (strict) · Tailwind CSS
- **Auth + DB:** Supabase (`@supabase/ssr`)
- **Live data:** Hostaway API (listings, reservations, calendar)
- **Charts:** Recharts

---

## ⚠️ Read first — secrets

The original `SPEC.md` shipped live tokens (GitHub PAT, Vercel token, Hostaway
key) in plaintext. **Rotate all three** — they should be considered compromised.
This project never commits secrets: everything reads from `process.env`, and
`.env.local` is gitignored. `SPEC.md` itself still contains the old tokens, so
do not commit it to a public repo (or scrub it first).

---

## 1. Install

```bash
npm install
```

Requires Node ≥ 18.18.

## 2. Configure environment

Copy the template and fill in the blanks:

```bash
cp .env.example .env.local
```

| Variable | Required | Where to get it |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase → Project Settings → API (already set) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ **(missing)** | Supabase → Project Settings → API → "anon public" |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ **(missing)** | Supabase → Project Settings → API → "service_role" |
| `HOSTAWAY_ACCOUNT_ID` | ✅ | `64209` (already set) |
| `HOSTAWAY_API_KEY` | ✅ | Hostaway client secret (already set — rotate) |
| `NEXT_PUBLIC_SITE_URL` | ✅ | `http://localhost:3000` locally; deployed origin in prod |
| `LIVELUXE_MGMT_FEE_PCT` | optional | Management fee as a fraction, e.g. `0.20`. Used by the financials view. |
| `ADMIN_NOTIFY_EMAIL` | optional | Defaults to `contact@liveluxeau.com` |
| `RESEND_API_KEY` | optional | Enables real email for owner-stay requests (see below) |

> **The two missing Supabase keys are not in the spec.** Login and all DB
> features will not work until you paste them in.

## 3. Create the database

In the Supabase SQL editor, run the migration:

```
supabase/migrations/0001_init.sql
```

This creates `owner_profiles`, `messages`, `owner_stay_requests`, an `is_admin()`
helper, and RLS policies.

## 4. Seed owners

Creates a passwordless (email-confirmed) Supabase auth user for each owner in
`lib/owners.json` and an `owner_profiles` row. Idempotent.

```bash
npm run seed
```

Owners sign in via **magic link** (or "forgot password" to set one). The admin
account is `contact@liveluxeau.com`.

## 5. Run

```bash
npm run dev          # http://localhost:3000
npm run build        # production build — must pass clean
npm run start
```

---

## Architecture

```
app/
  layout.tsx                Root layout, fonts (Merriweather Sans / Montserrat), branding
  login/                    Email+password and magic-link sign in
  auth/callback/            Magic-link code exchange
  (dashboard)/              Authenticated area (AppShell: header + nav)
    page.tsx                Dashboard: metrics, revenue chart, upcoming, quick actions
    bookings/               Filterable, paginated bookings table
    financials/             Monthly statement + breakdown + print-to-PDF + year selector
    book-stay/              Availability calendar + owner-stay request
    messages/               Owner ↔ team chat (polls every 30s)
    profile/                Account info, properties, change password
    loading.tsx / error.tsx Loading skeletons + error boundary
  api/
    hostaway/calendar/      Availability for the book-stay calendar
    messages/               GET/POST thread (owner-scoped; admin can target any owner)
    stay-requests/          GET/POST/PATCH owner-stay requests
components/                 AppShell, charts, tables, forms, UI primitives
lib/
  supabase/                 browser / server / admin clients + middleware session refresh
  hostaway.ts               OAuth token exchange + typed fetchers (server-only)
  owners.json + owners.ts   Owner → listing directory (shared with the seed script)
  auth.ts / scope.ts        Profile resolution + per-request listing scoping
  dashboard.ts              Reservation → metrics/chart aggregation
middleware.ts               Session refresh + route protection
supabase/migrations/        SQL schema + RLS
scripts/seed.mjs            Owner/profile seeding
```

**Authorization.** Middleware refreshes the session and redirects anonymous
users to `/login`. Server pages resolve the user's `owner_profiles` row; owners
are always scoped to their own `hostaway_listing_ids`, admins see the whole
portfolio and can narrow to one owner via the header switcher (`?owner=`).

## Notes & deviations from the spec

- **Supabase client library.** Uses `@supabase/ssr` (current, App-Router-native)
  instead of the deprecated `@supabase/auth-helpers-nextjs` named in the spec.
- **Hostaway auth.** The spec said "Bearer token = API key", but the Hostaway
  API actually uses OAuth2 client-credentials. `lib/hostaway.ts` exchanges the
  account id + key for a bearer token and caches it. The "API key" is the client
  secret.
- **Financial breakdown.** Owner net/payout and the LiveLuxe fee are *derived*
  from reservation fields, since no per-statement endpoint or contract fee rate
  was supplied. Set `LIVELUXE_MGMT_FEE_PCT` to your real rate. The statement is
  marked indicative.
- **PDF.** "Download statement (PDF)" uses the browser's print-to-PDF against a
  print-styled statement (no extra dependency). Reliable and themed.
- **Owner-stay emails.** Requests are always saved to Supabase. Actual email to
  `contact@liveluxeau.com` is sent only if `RESEND_API_KEY` is set; otherwise it
  is logged. Wire up any mailer in `lib/notify.ts`.
- **`npm run build`** could not be verified in the build environment used to
  author this (no network for `npm install`). Run it once locally to confirm.

---

## Deployment runbook (GitHub + Vercel)

> Do this from a machine with network access. Use **rotated** tokens.

### Push to GitHub (`claudia962/liveluxe-owner-dashboard`)

```bash
git init
git add .
git commit -m "LiveLuxe owner dashboard"
# Create the repo (gh) — or create it in the GitHub UI and skip this line:
gh repo create claudia962/liveluxe-owner-dashboard --private --source=. --remote=origin --push
# If not using gh:
#   git remote add origin https://github.com/claudia962/liveluxe-owner-dashboard.git
#   git push -u origin main
```

Confirm `.env.local` and `SPEC.md` are **not** in the commit (`.gitignore`
already excludes `.env*.local`; add `SPEC.md` if the repo is public).

### Deploy to Vercel

1. Import the GitHub repo at vercel.com → New Project (Framework: Next.js,
   Root: `.`). Or `vercel --prod` with the Vercel CLI.
2. Add Environment Variables (Production + Preview) — everything from
   `.env.local` **except** `GITHUB_TOKEN`/`VERCEL_TOKEN`:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`, `HOSTAWAY_ACCOUNT_ID`, `HOSTAWAY_API_KEY`,
   `NEXT_PUBLIC_SITE_URL` (set to the deployed URL), and optionally
   `LIVELUXE_MGMT_FEE_PCT`, `ADMIN_NOTIFY_EMAIL`, `RESEND_API_KEY`.
3. In Supabase → Authentication → URL Configuration, add the Vercel URL to
   **Redirect URLs** (`https://<your-app>.vercel.app/auth/callback`) so magic
   links work in production.
4. Deploy. Then run the SQL migration and `npm run seed` against the same
   Supabase project if you haven't already.
```

# PaisaPulse

A calm, production-quality personal finance app for Indian salaries, UPI and real life.

PaisaPulse turns your monthly take-home into a **daily spending budget**, sorts your
spends, detects recurring subscriptions only when there is evidence, and writes a
friendly **nightly recap**. It is a working full-stack app — not a mockup: real auth,
database, CRUD, calculations, charts, CSV import, notifications, exports and a
grounded assistant.

> **Money rule:** every amount is stored as integer **paise** (INR × 100). No floats.
> **Security rule:** PaisaPulse never asks for or stores net-banking passwords, UPI
> PINs, OTPs, card PINs or CVVs.

---

## What works

| Area | Status |
| --- | --- |
| Email/password auth, scrypt hashing, hashed sessions, password reset | ✅ |
| Onboarding wizard with live daily-budget preview | ✅ |
| Daily budget hero with circular progress and safe-to-spend | ✅ |
| Transactions CRUD, filters, search, edit, delete | ✅ |
| CSV import with column detection, preview, dedupe | ✅ |
| Learned merchant categorisation + manual corrections | ✅ |
| Analytics: trends, category donut, income vs expense, merchants | ✅ |
| Category budgets with 70/90/100% alerts | ✅ |
| Subscription detection (≥2 matching charges) | ✅ |
| Nightly / weekly / monthly reports | ✅ |
| In-app notification centre + preferences + quiet hours | ✅ |
| Real Web Push (service worker, VAPID, test notification) | ✅ optional |
| Installable PWA (manifest, maskable icon, iOS Add to Home Screen) | ✅ |
| Optional Resend email delivery | ✅ optional |
| Grounded assistant, optional OpenAI phrasing | ✅ |
| Settings: profile, bank labels, password, sessions, export, delete | ✅ |
| Account Aggregator integration boundary (disabled by design) | ✅ |
| Responsive mobile UI, empty/loading/error states | ✅ |
| Seeded demo account | ✅ |

---

## Stack

- **Next.js 15** (App Router, Server Actions, Route Handlers) + **React 19**
- **TypeScript** everywhere
- **Tailwind CSS 3** with a custom design system
- **Recharts** for charts, **Lucide** for icons
- **SQLite** via `better-sqlite3` for a zero-config, fully working local database
- `date-fns` + `date-fns-tz` with **Asia/Kolkata**
- `zod` for validation, `web-push` for push, optional Resend + OpenAI

The schema is normalized and deliberately portable. A Supabase/Postgres + RLS
migration path is included in [`docs/supabase-rls.sql`](docs/supabase-rls.sql).

---

## Quick start

```bash
# 1. Install
npm install

# 2. Create your env file
cp .env.example .env.local

# 3. (optional) generate push keys
npx web-push generate-vapid-keys
# paste NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT

# 4. Run
npm run dev
```

Open <http://localhost:3000>. The database is created automatically at
`./data/paisapulse.db`, system categories are seeded, and demo data is inserted when
the DB is empty (unless `SEED_DEMO=false` or `NODE_ENV=production`).

### Demo account

```
Email:    demo@paisapulse.in
Password: Demo@1234
```

Or click **Explore the demo** on the landing/login page. The demo includes:
₹1,00,000 monthly income, ₹20,000 savings target, ₹80,000 spending budget,
₹2,666.67 daily budget, six current-day expenses totalling ₹2,800, six months of
realistic history, budgets, subscriptions, recaps and notifications.

### Scripts

```bash
npm run dev            # development server
npm run build          # production build
npm start              # production server
npm run typecheck      # tsc --noEmit
npm run db:seed        # seed demo data if missing
npm run db:seed -- --force   # reseed the demo user
npm run db:reset       # delete the DB and recreate + seed
npm run test:finance   # pure money/date assertions
```

---

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_PATH` | no | SQLite file path. Default `./data/paisapulse.db`. |
| `SEED_DEMO` | no | `true` to seed the demo even in production. Defaults on outside production. |
| `NEXT_PUBLIC_APP_URL` | no | Used in password-reset links. Default `http://localhost:3000`. |
| `SESSION_SECRET` | recommended | Extra secret material for token hashing. |
| `SHOW_RESET_LINKS` | no | Show reset links in non-production. Defaults on outside production. |
| `CRON_SECRET` | for cron | Bearer secret for `/api/cron/notifications`. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | for push | Public VAPID key. |
| `VAPID_PRIVATE_KEY` | for push | Private VAPID key. |
| `VAPID_SUBJECT` | for push | `mailto:` contact for push services. |
| `RESEND_API_KEY` | for email | Enables email copies of recaps/alerts. |
| `EMAIL_FROM` | for email | Verified Resend sender. |
| `OPENAI_API_KEY` | optional | Enhances assistant phrasing. Facts still come from the ledger. |
| `OPENAI_MODEL` | optional | Default `gpt-4o-mini`. |
| `AA_FIU_PROVIDER`, `AA_CLIENT_ID`, `AA_CLIENT_SECRET`, `AA_WEBHOOK_SECRET` | future | Account Aggregator FIU credentials. |

See [`.env.example`](.env.example) for the full annotated list.

---

## How the money math works

1. **Monthly spending budget** = `monthly income − savings target`.
2. **Daily budget** = spending budget ÷ divisor:
   - `calendar_30` — always 30 days (simple),
   - `days_in_month` — 28/29/30/31 days,
   - `salary_cycle` — salary credit day to the day before the next credit.
3. **Spending totals include only `type = 'expense'`.**
   - `transfer` — money between your own accounts.
   - `investment` — SIPs, stocks, deposits (savings, not spending).
   - credit-card **bill payments** are recorded as `transfer` so the original card
     purchases are not double-counted.
4. **Savings progress** = income − spending, compared with the savings target.
5. **Utilisation** is capped visually at 100% but the real percentage is retained for
   copy (“105% of today”), so the app stays honest without shaming.

Budgets are per category per month. Alerts fire once per threshold per month using a
dedupe key, and are phrased gently.

---

## Architecture

```
app/
  (auth)/            login, signup, forgot/reset password
  (app)/             protected shell: dashboard, transactions, analytics,
                     budgets, subscriptions, reports, notifications,
                     settings, help
  onboarding/        three-step plan wizard
  api/               assistant, import, export, demo-login, health,
                     cron/notifications, push subscribe/unsubscribe/test
  actions/           server actions (auth, transactions, budgets,
                     subscriptions, notifications, settings)
components/          UI primitives, charts, dialogs, forms
lib/
  schema.ts          full normalized SQLite schema
  db.ts              connection, pragmas, category + demo seeding
  seed.ts            deterministic demo data
  finance.ts         budget math, dashboard, analytics, reports
  categorize.ts      merchant rules + learned corrections
  csv.ts             parser, column detection, dedupe, import
  subscriptions.ts   recurring-charge detection
  notifications.ts   report generation, alerts, in-app delivery
  push.ts            VAPID + Web Push delivery
  assistant.ts       deterministic grounded assistant + optional OpenAI
  account-aggregator.ts  disabled AA/FIU boundary
  auth.ts, password.ts, rate-limit.ts, audit.ts, validation.ts
app/manifest.ts      installable PWA metadata
app/apple-icon.tsx   generated iOS home-screen icon
scripts/             seed, reset, finance tests
docs/                deployment + Supabase/RLS migration
```

### Key API routes

| Method | Route | Notes |
| --- | --- | --- |
| `POST` | `/api/import` | Multipart CSV (`file`, optional `accountId`). Auth + rate limited. |
| `GET` | `/api/account/export` | Full JSON export (no secrets). |
| `POST` | `/api/assistant` | Grounded Q&A; optional OpenAI phrasing. |
| `POST` | `/api/demo-login` | Signs into the seeded demo account. |
| `GET` | `/api/cron/notifications?type=morning\|nightly\|weekly\|monthly` | `Authorization: Bearer $CRON_SECRET`. |
| `POST` | `/api/push/subscribe` / `unsubscribe` / `test` | Web Push lifecycle. |
| `GET` | `/api/health` | DB connectivity + demo availability. |

---

## CSV import

A template is available at
[`public/paisapulse-import-template.csv`](public/paisapulse-import-template.csv).

Supported headers are flexible (case-insensitive, common Indian bank aliases):

```csv
date,merchant,amount,type,category,payment_method,notes
2026-05-05,Blinkit,600,expense,Groceries,upi,Weekly groceries
```

- `debit` / `credit` columns are supported instead of a signed amount.
- Dates accept `YYYY-MM-DD`, `DD/MM/YYYY`, `DD-MM-YYYY` and common variants.
- Amounts accept `₹`, Indian commas and accounting parentheses.
- Rows are deduplicated by a stable hash of user, date, merchant, amount and type.
- The importer reports imported / duplicate / skipped counts and errors.
- Transfers, card bills and investments are categorised but excluded from spending.

Never import files containing passwords, PINs or OTPs.

---

## Notifications and scheduled jobs

In-app notifications always work. Email and push are optional.

```bash
# Nightly recap for every opted-in, onboarded user
curl -H "Authorization: Bearer $CRON_SECRET" \
  "https://your-app.example/api/cron/notifications?type=nightly"
```

Schedule with any cron runner (Vercel Cron, GitHub Actions, Fly machines, etc.):

```cron
0 21 * * *   nightly
0 8  * * *   morning
0 20 * * 0   weekly
0 20 1 * *   monthly
```

The endpoint is idempotent per user/day (or month) through dedupe keys, records an
audit entry, and respects each user’s preferences. Push respects quiet hours.

### Web Push setup

```bash
npx web-push generate-vapid-keys
```

Set the three VAPID variables, restart, then open **Notifications → On this device →
Enable** and send a test. The service worker is served from `/sw.js` and only handles
push; it does **not** cache private financial data for offline use. On iOS, the app
must be added to the Home Screen before push is available.

---

## Assistant

The default assistant is deterministic and grounded:

- It reads real totals, categories, budgets, subscriptions and recaps.
- It refuses to invent numbers. If data is missing, it says so.
- Optional `OPENAI_API_KEY` only improves phrasing; the facts and guardrails remain.

Example questions:

- “How much did I spend on food this month?”
- “What’s left in my daily budget?”
- “Which subscriptions am I paying for?”
- “Compare this week with last week.”

---

## Security & privacy

- Passwords: salted **scrypt**, constant-time comparison.
- Sessions: 32-byte random tokens, stored only as hashes, HTTP-only `SameSite=Lax`
  cookies, 30-day expiry, per-device revocation.
- Authorization: every read/write is scoped by `user_id`; the Supabase migration uses
  row-level security for the same guarantee.
- Rate limits: login, signup, password reset, imports and exports.
- Audit log: auth events, account changes, imports, exports, deletions.
- CSRF: mutating route handlers reject cross-origin requests.
- CSP and security headers configured in `next.config.ts`.
- Export and hard delete are first-class features.
- **No banking secrets are ever collected.** Automatic bank sync is an explicit,
  disabled Account Aggregator boundary requiring an RBI-regulated AA and FIU
  agreement.

---

## Deployment

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for a step-by-step guide. The short
version:

- SQLite needs a **persistent disk**. Fly.io, Render, Railway or a VPS with a volume
  work well. Serverless filesystems (including default Vercel) are ephemeral.
- For a serverless-first production deployment, migrate to Postgres/Supabase using
  [`docs/supabase-rls.sql`](docs/supabase-rls.sql), then swap `lib/db.ts` for a
  Postgres client. The domain logic and UI stay the same.
- Set a strong `SESSION_SECRET` and `CRON_SECRET`, disable demo seeding, configure
  VAPID/Resend as needed, and put the app behind HTTPS.

---

## Testing

```bash
npm run typecheck
npm run test:finance
npm run build
```

Manual smoke test:

1. Open the landing page → **Explore the demo**.
2. Check the dashboard daily budget, recent transactions and recap.
3. Add/edit/delete a transaction; watch the daily budget move.
4. Import the template CSV; confirm duplicates are skipped.
5. Create a category budget and cross a threshold.
6. Scan subscriptions; confirm only repeated charges appear.
7. Open Reports and navigate between days.
8. Enable push (if VAPID configured) and send a test.
9. Export data, change password, revoke sessions.
10. Sign up a fresh user and complete onboarding.

---

## Known limitations / next steps

- SQLite is single-node. Postgres + RLS is the production path for horizontal scale.
- Account Aggregator is a boundary, not a live integration; it needs partner
  credentials and consent artefacts.
- Email and AI are optional adapters; the app is fully functional without them.
- CSP currently allows `unsafe-inline`/`unsafe-eval` for Next.js compatibility;
  tighten with nonces before a high-security deployment.
- No multi-currency support (INR only, by design).

---

Built for Indian salaries, UPI and real life. No judgement, just awareness.

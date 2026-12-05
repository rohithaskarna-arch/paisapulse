# Deploying PaisaPulse

PaisaPulse ships with SQLite so it runs anywhere with a disk. This guide covers a
single-node production deployment, Docker, scheduled notifications, and the
Postgres/Supabase migration path.

---

## 1. Before you deploy

1. **Generate secrets**
   ```bash
   openssl rand -hex 32   # SESSION_SECRET
   openssl rand -hex 32   # CRON_SECRET
   npx web-push generate-vapid-keys   # optional push
   ```
2. **Decide on demo data**
   - Keep `SEED_DEMO=true` only for a public demo instance.
   - For real users set `SEED_DEMO=false`. The schema and system categories are
     created automatically; no demo user is inserted.
3. **Configure email/AI only if you need them.** The app works without Resend,
   OpenAI and Web Push.

---

## 2. Environment

Minimum production `.env`:

```env
DATABASE_PATH=/data/paisapulse.db
SEED_DEMO=false
NEXT_PUBLIC_APP_URL=https://app.example.com
SESSION_SECRET=<64-char hex>
CRON_SECRET=<64-char hex>
SHOW_RESET_LINKS=false
```

Optional:

```env
NEXT_PUBLIC_VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
VAPID_SUBJECT=mailto:hello@example.com
RESEND_API_KEY=...
EMAIL_FROM="PaisaPulse <hello@example.com>"
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-4o-mini
```

Set `NEXT_PUBLIC_*` variables at **build time** (Next.js inlines them). Set secrets at
runtime.

---

## 3. Option A — Node process on a VPS / VM

```bash
git clone <your-repo> paisapulse
cd paisapulse
npm ci
cp .env.example .env.local
# edit .env.local
npm run build
mkdir -p data
NODE_ENV=production npm start
```

Use a process manager (systemd, PM2) and a reverse proxy (Caddy, Nginx) with HTTPS.
Back up the SQLite file (and `-wal`/`-shm`) regularly, or use `sqlite3 .backup`.

### systemd example

```ini
[Unit]
Description=PaisaPulse
After=network.target

[Service]
Type=simple
WorkingDirectory=/srv/paisapulse
EnvironmentFile=/srv/paisapulse/.env.local
ExecStart=/usr/bin/npm start
Restart=always
User=paisapulse

[Install]
WantedBy=multi-user.target
```

---

## 4. Option B — Docker

A multi-stage `Dockerfile` and `docker-compose.yml` are included.

```bash
docker compose up -d --build
```

The compose file mounts a named volume at `/data` and sets
`DATABASE_PATH=/data/paisapulse.db`. Change `SEED_DEMO` to `false` before real use.

```bash
docker compose logs -f
docker compose exec app npm run db:seed      # optional demo seed
docker compose exec app npm run db:reset     # destructive reset
```

> **Never** run SQLite on an ephemeral filesystem. Containers must mount a persistent
> volume. Do not scale the same SQLite file across multiple writers.

---

## 5. Option C — Vercel / serverless

The default Vercel filesystem is ephemeral, so SQLite writes are not durable. Choose
one:

1. **Use a persistent-volume host** (Fly.io, Render, Railway, a VM) for the SQLite
   build. This is the least work.
2. **Migrate to Postgres/Supabase** and swap the data layer. Use
   [`supabase-rls.sql`](supabase-rls.sql) as the starting schema. The finance,
   notification, CSV and assistant logic can stay in TypeScript; replace the
   synchronous `better-sqlite3` calls with a Postgres client (`postgres`, `pg`, or
   `@supabase/supabase-js`).

If you deploy the SQLite build to a platform with a disk, add the platform’s disk at
`/data` and set `DATABASE_PATH=/data/paisapulse.db`.

---

## 6. Scheduled notifications

Call the cron endpoint from any scheduler:

```bash
curl -fsS -H "Authorization: Bearer $CRON_SECRET" \
  "https://app.example.com/api/cron/notifications?type=nightly"
```

Recommended schedule (server timezone is irrelevant; report dates use IST):

| Type | Cron |
| --- | --- |
| `morning` | `0 8 * * *` |
| `nightly` | `0 21 * * *` |
| `weekly` | `0 20 * * 0` |
| `monthly` | `0 20 1 * *` |

The endpoint:

- requires `CRON_SECRET`,
- only selects onboarded users who enabled that report,
- dedupes per user/day (or month),
- writes an audit log entry,
- sends in-app notifications, optional email, and optional push (quiet hours apply).

Protect the secret. Rotate it if leaked.

---

## 7. Web Push

1. `npx web-push generate-vapid-keys`
2. Set `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`.
3. Rebuild so the public key is inlined.
4. Serve the app over **HTTPS** (required by service workers; localhost is exempt).
5. Open Notifications → Enable → Send test.

The service worker at `/sw.js` handles push and notification clicks only. It does not
cache private pages. On iOS, users must add the app to the Home Screen first.

---

## 8. Email

Create a Resend account, verify a sending domain, and set `RESEND_API_KEY` +
`EMAIL_FROM`. Without them, notifications remain in-app and the test-email button
explains that delivery is not configured. Password reset links are shown only when
`SHOW_RESET_LINKS=true` or outside production.

---

## 9. Database operations

```bash
# Backup (safe with WAL)
sqlite3 data/paisapulse.db ".backup 'backup-$(date +%F).db'"

# Reset demo data (destructive)
npm run db:reset

# Reseed the demo user only
npm run db:seed -- --force
```

For Postgres, use your provider’s automated backups and point-in-time recovery.

---

## 10. Health checks

```bash
curl -fsS https://app.example.com/api/health
```

Returns database connectivity, user/transaction counts and demo availability. Use it
as a liveness/readiness probe.

---

## 11. Post-deploy checklist

- [ ] HTTPS enabled and HSTS considered at the proxy.
- [ ] `SEED_DEMO=false` (unless it is intentionally a public demo).
- [ ] Strong `SESSION_SECRET` and `CRON_SECRET`.
- [ ] `SHOW_RESET_LINKS=false` in production.
- [ ] Persistent disk mounted for SQLite, or Postgres migration complete.
- [ ] Cron jobs configured with the bearer secret.
- [ ] Backups verified by restoring to a scratch location.
- [ ] `npm run typecheck`, `npm run test:finance`, `npm run build` pass in CI.
- [ ] Demo smoke test performed on the deployed URL.
- [ ] CSP reviewed; tighten `unsafe-inline`/`unsafe-eval` with nonces if required.

---

## 12. Supabase / Postgres migration notes

The SQLite schema is intentionally close to the Postgres one:

- `TEXT` IDs → `uuid` (or keep text IDs).
- `INTEGER` paise → `bigint`.
- `TEXT` ISO timestamps → `timestamptz`.
- `INTEGER` booleans → `boolean`.
- `CHECK` constraints carry over.
- Every user-owned table has `user_id`; enable RLS and use `auth.uid()`.

See [`supabase-rls.sql`](supabase-rls.sql) for tables, indexes and policies. After
migration:

1. Replace `lib/db.ts` with a Postgres pool/client.
2. Convert synchronous queries to async and update call sites (they are already
   mostly inside `async` server components/actions).
3. Keep money in integer paise (`bigint`) and parse with `Number` only at the
   presentation boundary.
4. Move demo seeding into a one-off SQL/seed script.
5. Set `SUPABASE_URL`, `SUPABASE_ANON_KEY` and (server only) `SUPABASE_SERVICE_ROLE_KEY`
   if you use Supabase Auth/storage.

Do not expose the service-role key to the browser.

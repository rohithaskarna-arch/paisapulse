-- PaisaPulse — Supabase / Postgres schema with Row Level Security
-- ---------------------------------------------------------------------------
-- This is the production migration path from the local SQLite schema.
-- Money is stored as BIGINT paise (INR × 100). Never use floating point.
-- Apply with `supabase db push` or the SQL editor.
--
-- Assumptions:
--   * Supabase Auth manages users in auth.users.
--   * Text IDs are used to stay close to the app's existing IDs.
--   * System categories (user_id IS NULL) are managed by the service role.
--   * All user-owned rows are protected by `user_id = auth.uid()`.
-- ---------------------------------------------------------------------------

create extension if not exists pgcrypto;

-- ─── Profiles ───────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  monthly_income_paise bigint not null default 0 check (monthly_income_paise >= 0),
  savings_target_paise bigint not null default 0 check (savings_target_paise >= 0),
  salary_credit_day integer not null default 1 check (salary_credit_day between 1 and 31),
  budget_method text not null default 'calendar_30'
    check (budget_method in ('calendar_30', 'days_in_month', 'salary_cycle')),
  onboarding_complete boolean not null default false,
  timezone text not null default 'Asia/Kolkata',
  currency text not null default 'INR',
  consented_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ─── Categories ─────────────────────────────────────────────────────────────
create table if not exists public.categories (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  slug text not null,
  name text not null,
  icon text not null,
  color text not null,
  kind text not null default 'expense'
    check (kind in ('expense', 'income', 'transfer', 'investment')),
  sort_order integer not null default 0,
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists idx_categories_scope_slug
  on public.categories (coalesce(user_id::text, 'system'), slug);

-- ─── Bank accounts ──────────────────────────────────────────────────────────
create table if not exists public.bank_accounts (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  institution text not null,
  account_type text not null default 'savings'
    check (account_type in ('savings', 'current', 'credit_card', 'wallet')),
  last4 text check (last4 is null or last4 ~ '^[0-9]{4}$'),
  balance_paise bigint not null default 0,
  source text not null default 'manual',
  is_primary boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_bank_accounts_user on public.bank_accounts(user_id);

-- ─── Transactions ───────────────────────────────────────────────────────────
create table if not exists public.transactions (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id text references public.bank_accounts(id) on delete set null,
  category_id text not null references public.categories(id) on delete restrict,
  merchant text not null,
  amount_paise bigint not null check (amount_paise > 0),
  type text not null default 'expense'
    check (type in ('expense', 'income', 'transfer', 'refund', 'investment')),
  payment_method text not null default 'other'
    check (payment_method in ('upi', 'debit_card', 'credit_card', 'net_banking', 'cash', 'auto_debit', 'other')),
  occurred_at timestamptz not null,
  occurred_on date not null,
  notes text,
  source text not null default 'manual'
    check (source in ('manual', 'csv', 'demo', 'account_aggregator')),
  external_id text,
  dedupe_key text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists idx_transactions_user_date
  on public.transactions(user_id, occurred_on desc) where deleted_at is null;
create index if not exists idx_transactions_user_category
  on public.transactions(user_id, category_id) where deleted_at is null;
create index if not exists idx_transactions_user_merchant
  on public.transactions(user_id, merchant) where deleted_at is null;
create unique index if not exists idx_transactions_dedupe
  on public.transactions(user_id, dedupe_key)
  where dedupe_key is not null and deleted_at is null;

-- ─── Budgets ────────────────────────────────────────────────────────────────
create table if not exists public.budgets (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id text not null references public.categories(id) on delete cascade,
  amount_paise bigint not null check (amount_paise > 0),
  month text not null check (month ~ '^[0-9]{4}-[0-9]{2}$'),
  warn_threshold integer not null default 70 check (warn_threshold between 10 and 100),
  alert_threshold integer not null default 90 check (alert_threshold between 10 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, category_id, month),
  check (warn_threshold < alert_threshold)
);
create index if not exists idx_budgets_user_month on public.budgets(user_id, month);

-- ─── Subscriptions ──────────────────────────────────────────────────────────
create table if not exists public.subscriptions (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  merchant text not null,
  normalized_merchant text not null,
  amount_paise bigint not null check (amount_paise > 0),
  frequency text not null check (frequency in ('weekly', 'monthly', 'quarterly', 'yearly')),
  next_expected_date date,
  last_seen_date date,
  first_seen_date date,
  confidence integer not null default 0 check (confidence between 0 and 100),
  status text not null default 'active' check (status in ('active', 'forgotten', 'cancelled')),
  category_id text references public.categories(id) on delete set null,
  transaction_count integer not null default 0,
  source text not null default 'detected',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_subscriptions_user on public.subscriptions(user_id, status);

-- ─── Notifications ──────────────────────────────────────────────────────────
create table if not exists public.notifications (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  channel text not null default 'in_app' check (channel in ('in_app', 'email', 'push')),
  status text not null default 'sent' check (status in ('scheduled', 'sent', 'read', 'failed')),
  scheduled_for timestamptz,
  sent_at timestamptz,
  read_at timestamptz,
  metadata jsonb,
  dedupe_key text,
  created_at timestamptz not null default now()
);
create unique index if not exists idx_notifications_dedupe
  on public.notifications(user_id, dedupe_key) where dedupe_key is not null;
create index if not exists idx_notifications_user
  on public.notifications(user_id, created_at desc);

-- ─── Preferences & consents ─────────────────────────────────────────────────
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  morning_budget_enabled boolean not null default true,
  morning_time text not null default '08:00',
  nightly_report_enabled boolean not null default true,
  nightly_time text not null default '21:00',
  weekly_report_enabled boolean not null default true,
  monthly_report_enabled boolean not null default true,
  budget_alerts_enabled boolean not null default true,
  email_enabled boolean not null default false,
  push_enabled boolean not null default false,
  quiet_hours_start text not null default '22:30',
  quiet_hours_end text not null default '07:30',
  updated_at timestamptz not null default now()
);

create table if not exists public.user_consents (
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_type text not null,
  granted boolean not null default false,
  version text not null default '1.0',
  updated_at timestamptz not null default now(),
  primary key (user_id, consent_type)
);

-- ─── Learned category rules ─────────────────────────────────────────────────
create table if not exists public.category_rules (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  pattern text not null,
  category_id text not null references public.categories(id) on delete cascade,
  priority integer not null default 100,
  source text not null default 'learned',
  hits integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_category_rules_user on public.category_rules(user_id, priority);

-- ─── Summaries ──────────────────────────────────────────────────────────────
create table if not exists public.daily_summaries (
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  budget_paise bigint not null default 0,
  spent_paise bigint not null default 0,
  income_paise bigint not null default 0,
  transaction_count integer not null default 0,
  generated_at timestamptz not null default now(),
  primary key (user_id, date)
);

create table if not exists public.monthly_summaries (
  user_id uuid not null references auth.users(id) on delete cascade,
  month text not null,
  income_paise bigint not null default 0,
  spent_paise bigint not null default 0,
  savings_paise bigint not null default 0,
  generated_at timestamptz not null default now(),
  primary key (user_id, month)
);

-- ─── Assistant, audit, push, rate limits ────────────────────────────────────
create table if not exists public.assistant_messages (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  metadata jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_assistant_messages_user
  on public.assistant_messages(user_id, created_at desc);

create table if not exists public.audit_logs (
  id text primary key default gen_random_uuid()::text,
  user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb,
  ip text,
  user_agent text,
  created_at timestamptz not null default now()
);
create index if not exists idx_audit_logs_user on public.audit_logs(user_id, created_at desc);

create table if not exists public.web_push_subscriptions (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_push_user on public.web_push_subscriptions(user_id);

-- Service-role only. No RLS policies are defined, so anon/authenticated cannot read.
create table if not exists public.rate_limits (
  key text primary key,
  window_start bigint not null,
  count integer not null default 0
);

-- ─── Enable RLS ─────────────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.bank_accounts enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.subscriptions enable row level security;
alter table public.notifications enable row level security;
alter table public.user_preferences enable row level security;
alter table public.user_consents enable row level security;
alter table public.category_rules enable row level security;
alter table public.daily_summaries enable row level security;
alter table public.monthly_summaries enable row level security;
alter table public.assistant_messages enable row level security;
alter table public.audit_logs enable row level security;
alter table public.web_push_subscriptions enable row level security;
alter table public.rate_limits enable row level security;

-- ─── Policies ───────────────────────────────────────────────────────────────

-- Profiles: a user can only see and edit their own plan.
create policy "profiles_select_own" on public.profiles
  for select using (user_id = auth.uid());
create policy "profiles_insert_own" on public.profiles
  for insert with check (user_id = auth.uid());
create policy "profiles_update_own" on public.profiles
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "profiles_delete_own" on public.profiles
  for delete using (user_id = auth.uid());

-- Categories: system rows are readable by everyone; users own custom rows.
create policy "categories_select" on public.categories
  for select using (user_id is null or user_id = auth.uid());
create policy "categories_insert_own" on public.categories
  for insert with check (user_id = auth.uid());
create policy "categories_update_own" on public.categories
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "categories_delete_own" on public.categories
  for delete using (user_id = auth.uid());

-- Standard user-owned tables.
create policy "bank_accounts_all_own" on public.bank_accounts
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "transactions_all_own" on public.transactions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "budgets_all_own" on public.budgets
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "subscriptions_all_own" on public.subscriptions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "notifications_select_own" on public.notifications
  for select using (user_id = auth.uid());
create policy "notifications_insert_own" on public.notifications
  for insert with check (user_id = auth.uid());
create policy "notifications_update_own" on public.notifications
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notifications_delete_own" on public.notifications
  for delete using (user_id = auth.uid());

create policy "preferences_all_own" on public.user_preferences
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "consents_all_own" on public.user_consents
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "category_rules_all_own" on public.category_rules
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "daily_summaries_all_own" on public.daily_summaries
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "monthly_summaries_all_own" on public.monthly_summaries
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "assistant_messages_select_own" on public.assistant_messages
  for select using (user_id = auth.uid());
create policy "assistant_messages_insert_own" on public.assistant_messages
  for insert with check (user_id = auth.uid());
create policy "assistant_messages_delete_own" on public.assistant_messages
  for delete using (user_id = auth.uid());

-- Audit logs: append-only for the owner.
create policy "audit_logs_select_own" on public.audit_logs
  for select using (user_id = auth.uid());
create policy "audit_logs_insert_own" on public.audit_logs
  for insert with check (user_id = auth.uid());
-- No update/delete policy: audit history is immutable for clients.

create policy "push_subscriptions_all_own" on public.web_push_subscriptions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- rate_limits intentionally has no policies: only the service role may touch it.

-- ─── Updated-at trigger ─────────────────────────────────────────────────────
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'bank_accounts', 'transactions', 'budgets',
    'subscriptions', 'user_preferences', 'category_rules'
  ]
  loop
    execute format(
      'drop trigger if exists trg_%1$s_touch on public.%1$s', table_name
    );
    execute format(
      'create trigger trg_%1$s_touch before update on public.%1$s
       for each row execute function public.touch_updated_at()', table_name
    );
  end loop;
end;
$$;

-- ─── Notes for the application layer ────────────────────────────────────────
-- 1. Use auth.uid() as the user_id on every insert.
-- 2. Keep spending totals limited to type = 'expense'; transfers, investments and
--    credit-card bill payments must stay out of spending.
-- 3. Store money as bigint paise. Parse/format at the UI boundary only.
-- 4. System categories are inserted by the service role during deployment.
-- 5. Never store banking passwords, UPI PINs, OTPs, card PINs or CVVs.

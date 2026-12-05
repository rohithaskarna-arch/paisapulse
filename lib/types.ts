export type TransactionType =
  | "expense"
  | "income"
  | "transfer"
  | "refund"
  | "investment";

export type PaymentMethod =
  | "upi"
  | "debit_card"
  | "credit_card"
  | "net_banking"
  | "cash"
  | "auto_debit"
  | "other";

export type BudgetMethod = "calendar_30" | "days_in_month" | "salary_cycle";

export type TransactionSource =
  | "manual"
  | "csv"
  | "demo"
  | "account_aggregator";

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  is_demo: number;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
}

export interface ProfileRow {
  user_id: string;
  monthly_income_paise: number;
  savings_target_paise: number;
  salary_credit_day: number;
  budget_method: BudgetMethod;
  onboarding_complete: number;
  timezone: string;
  currency: string;
  consented_at: string | null;
  updated_at: string;
}

export interface CategoryRow {
  id: string;
  user_id: string | null;
  slug: string;
  name: string;
  icon: string;
  color: string;
  kind: "expense" | "income" | "transfer" | "investment";
  sort_order: number;
  is_system: number;
  created_at: string;
}

export interface BankAccountRow {
  id: string;
  user_id: string;
  name: string;
  institution: string;
  account_type: string;
  last4: string | null;
  balance_paise: number;
  source: string;
  is_primary: number;
  is_demo: number;
  created_at: string;
  updated_at: string;
}

export interface TransactionRow {
  id: string;
  user_id: string;
  account_id: string | null;
  category_id: string;
  merchant: string;
  amount_paise: number;
  type: TransactionType;
  payment_method: PaymentMethod;
  occurred_at: string;
  occurred_on: string;
  notes: string | null;
  source: TransactionSource;
  external_id: string | null;
  dedupe_key: string | null;
  is_demo: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  category_name?: string;
  category_color?: string;
  category_icon?: string;
  account_name?: string | null;
}

export interface BudgetRow {
  id: string;
  user_id: string;
  category_id: string;
  amount_paise: number;
  month: string;
  warn_threshold: number;
  alert_threshold: number;
  created_at: string;
  updated_at: string;
  category_name?: string;
  category_color?: string;
  category_icon?: string;
}

export interface SubscriptionRow {
  id: string;
  user_id: string;
  merchant: string;
  normalized_merchant: string;
  amount_paise: number;
  frequency: "weekly" | "monthly" | "quarterly" | "yearly";
  next_expected_date: string | null;
  last_seen_date: string | null;
  first_seen_date: string | null;
  confidence: number;
  status: "active" | "forgotten" | "cancelled";
  category_id: string | null;
  transaction_count: number;
  source: string;
  is_demo: number;
  created_at: string;
  updated_at: string;
  category_name?: string;
  category_color?: string;
  category_icon?: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  channel: "in_app" | "email" | "push";
  status: "scheduled" | "sent" | "read" | "failed";
  scheduled_for: string | null;
  sent_at: string | null;
  read_at: string | null;
  metadata: string | null;
  dedupe_key: string | null;
  created_at: string;
}

export interface PreferencesRow {
  user_id: string;
  morning_budget_enabled: number;
  morning_time: string;
  nightly_report_enabled: number;
  nightly_time: string;
  weekly_report_enabled: number;
  monthly_report_enabled: number;
  budget_alerts_enabled: number;
  email_enabled: number;
  push_enabled: number;
  quiet_hours_start: string;
  quiet_hours_end: string;
  updated_at: string;
}

export interface DailySummaryRow {
  user_id: string;
  date: string;
  budget_paise: number;
  spent_paise: number;
  income_paise: number;
  transaction_count: number;
  generated_at: string;
}

export interface MonthlySummaryRow {
  user_id: string;
  month: string;
  income_paise: number;
  spent_paise: number;
  savings_paise: number;
  generated_at: string;
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  isDemo: boolean;
  createdAt: string;
  profile: ProfileRow;
  preferences: PreferencesRow;
}

export interface CategoryBreakdown {
  categoryId: string;
  name: string;
  color: string;
  icon: string;
  amountPaise: number;
  percentage: number;
  count: number;
}

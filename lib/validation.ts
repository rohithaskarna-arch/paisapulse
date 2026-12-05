import { z } from "zod";
import { parseINRToPaise } from "@/lib/money";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address")
  .max(254);

const password = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128, "Password is too long")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/\d/, "Include at least one number");

const name = z
  .string()
  .trim()
  .min(2, "Enter your name")
  .max(80, "Name is too long");

const amountString = z
  .string()
  .trim()
  .min(1, "Amount is required")
  .transform((value, ctx) => {
    try {
      const paise = parseINRToPaise(value);
      if (paise < 0) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Amount cannot be negative" });
        return z.NEVER;
      }
      return paise;
    } catch (error) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: error instanceof Error ? error.message : "Enter a valid amount",
      });
      return z.NEVER;
    }
  });

export const signupSchema = z.object({
  name,
  email,
  password,
  consent: z.literal("on", {
    errorMap: () => ({ message: "Please accept the privacy notice to continue" }),
  }),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password").max(128),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  token: z.string().min(20),
  password,
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  path: ["confirmPassword"],
  message: "Passwords do not match",
});

export const onboardingSchema = z.object({
  monthlyIncome: amountString.refine((value) => value >= 100, "Income must be at least ₹1"),
  savingsTarget: amountString,
  salaryCreditDay: z.coerce.number().int().min(1).max(31),
  budgetMethod: z.enum(["calendar_30", "days_in_month", "salary_cycle"]),
  bankName: z.string().trim().max(80).optional(),
  bankInstitution: z.string().trim().max(80).optional(),
  bankLast4: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Enter the last 4 digits")
    .optional()
    .or(z.literal("")),
  notificationConsent: z.string().optional(),
}).refine((data) => data.savingsTarget < data.monthlyIncome, {
  path: ["savingsTarget"],
  message: "Savings target should be less than your monthly income",
});

export const transactionSchema = z.object({
  id: z.string().optional(),
  merchant: z.string().trim().min(1, "Merchant is required").max(120),
  amount: amountString.refine((value) => value > 0, "Amount must be greater than zero"),
  type: z.enum(["expense", "income", "transfer", "refund", "investment"]),
  categoryId: z.string().min(1, "Choose a category"),
  paymentMethod: z.enum([
    "upi",
    "debit_card",
    "credit_card",
    "net_banking",
    "cash",
    "auto_debit",
    "other",
  ]),
  occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date"),
  occurredTime: z.string().regex(/^\d{2}:\d{2}$/, "Choose a valid time").default("12:00"),
  accountId: z.string().optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export const budgetSchema = z.object({
  id: z.string().optional(),
  categoryId: z.string().min(1),
  amount: amountString.refine((value) => value > 0, "Budget must be greater than zero"),
  month: z.string().regex(/^\d{4}-\d{2}$/),
  warnThreshold: z.coerce.number().int().min(10).max(100).default(70),
  alertThreshold: z.coerce.number().int().min(10).max(100).default(90),
}).refine((data) => data.warnThreshold < data.alertThreshold, {
  path: ["alertThreshold"],
  message: "Alert threshold must be higher than the warning threshold",
});

export const profileSchema = z.object({
  name,
  monthlyIncome: amountString.refine((value) => value >= 100, "Income must be at least ₹1"),
  savingsTarget: amountString,
  salaryCreditDay: z.coerce.number().int().min(1).max(31),
  budgetMethod: z.enum(["calendar_30", "days_in_month", "salary_cycle"]),
}).refine((data) => data.savingsTarget < data.monthlyIncome, {
  path: ["savingsTarget"],
  message: "Savings target should be less than your monthly income",
});

export const preferencesSchema = z.object({
  morningBudgetEnabled: z.string().optional(),
  morningTime: z.string().regex(/^\d{2}:\d{2}$/).default("08:00"),
  nightlyReportEnabled: z.string().optional(),
  nightlyTime: z.string().regex(/^\d{2}:\d{2}$/).default("21:00"),
  weeklyReportEnabled: z.string().optional(),
  monthlyReportEnabled: z.string().optional(),
  budgetAlertsEnabled: z.string().optional(),
  emailEnabled: z.string().optional(),
  pushEnabled: z.string().optional(),
  quietHoursStart: z.string().regex(/^\d{2}:\d{2}$/).default("22:30"),
  quietHoursEnd: z.string().regex(/^\d{2}:\d{2}$/).default("07:30"),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: password,
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  path: ["confirmPassword"],
  message: "Passwords do not match",
});

export const bankAccountSchema = z.object({
  name: z.string().trim().min(1, "Give this account a name").max(80),
  institution: z.string().trim().min(1, "Choose a bank").max(80),
  accountType: z.enum(["savings", "current", "credit_card", "wallet"]),
  last4: z.string().trim().regex(/^\d{4}$/, "Enter the last 4 digits"),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Enter your password to confirm"),
  confirmation: z.literal("DELETE", {
    errorMap: () => ({ message: "Type DELETE to confirm" }),
  }),
});

export const assistantQuestionSchema = z.object({
  question: z.string().trim().min(2, "Ask a question").max(600),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type TransactionInput = z.infer<typeof transactionSchema>;
export type OnboardingInput = z.infer<typeof onboardingSchema>;

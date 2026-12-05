const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrWithPaise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrCompact = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
});

export function formatINR(
  paise: number,
  options: { decimals?: boolean; compact?: boolean; signed?: boolean } = {},
): string {
  const value = paise / 100;
  const formatter = options.compact
    ? inrCompact
    : options.decimals
      ? inrWithPaise
      : inr;
  const formatted = formatter.format(value);
  if (options.signed && paise > 0) return `+${formatted}`;
  return formatted;
}

export function formatNumberINR(paise: number): string {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(
    Math.round(paise / 100),
  );
}

export function formatPercent(value: number, decimals = 0): string {
  return `${value.toFixed(decimals)}%`;
}

/**
 * Converts a rupee string into integer paise without floating-point
 * arithmetic. Handles Indian commas, ₹ symbols, and accounting parentheses.
 */
export function parseINRToPaise(input: string | number): number {
  if (typeof input === "number") {
    if (!Number.isFinite(input)) throw new Error("Invalid amount");
    return Math.round(input * 100);
  }

  let value = input.trim();
  if (!value) throw new Error("Amount is required");

  const isNegative = /^\(.*\)$/.test(value);
  value = value
    .replace(/[₹,\s]/g, "")
    .replace(/^\((.*)\)$/, "$1")
    .replace(/(cr|dr)$/i, "");

  if (!/^-?\d+(\.\d{1,4})?$/.test(value)) {
    throw new Error("Enter a valid amount");
  }

  const negative = isNegative || value.startsWith("-");
  const unsigned = value.replace(/^-/, "");
  const [whole, fraction = ""] = unsigned.split(".");
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, "0").slice(0, 2));
  if (!Number.isSafeInteger(paise)) throw new Error("Amount is too large");
  return negative ? -paise : paise;
}

export function paiseToRupees(paise: number): number {
  return Math.round(paise) / 100;
}

export function percentage(part: number, total: number): number {
  if (total <= 0) return 0;
  return (part / total) * 100;
}

export function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export function roundPaise(value: number): number {
  return Math.round(value);
}

export function savingsRate(incomePaise: number, spentPaise: number): number {
  if (incomePaise <= 0) return 0;
  return ((incomePaise - spentPaise) / incomePaise) * 100;
}

import "server-only";

/**
 * Account Aggregator integration boundary.
 *
 * PaisaPulse never asks for or stores net-banking passwords, UPI PINs, OTPs or
 * card PINs. Automated bank connectivity requires an RBI-regulated Account
 * Aggregator (AA) and an FIU agreement. This module defines the boundary that a
 * production partner adapter should implement. It is intentionally disabled
 * until credentials and the required consent artefacts are configured.
 */

export interface AaStatus {
  configured: boolean;
  provider: string | null;
  requiredEnv: string[];
  consentFlow: string;
  notes: string;
}

export interface AaConsentRequest {
  userId: string;
  mobileNumber: string;
  fiTypes: Array<"DEPOSIT" | "CREDIT_CARD">;
  purposeCode: string;
  consentDurationDays: number;
}

export function getAccountAggregatorStatus(): AaStatus {
  const configured = Boolean(
    process.env.AA_FIU_PROVIDER &&
      process.env.AA_CLIENT_ID &&
      process.env.AA_CLIENT_SECRET &&
      process.env.AA_WEBHOOK_SECRET,
  );
  return {
    configured,
    provider: process.env.AA_FIU_PROVIDER ?? null,
    requiredEnv: [
      "AA_FIU_PROVIDER",
      "AA_CLIENT_ID",
      "AA_CLIENT_SECRET",
      "AA_WEBHOOK_SECRET",
    ],
    consentFlow:
      "Consent artefact → AA redirect → user approval → signed FI data fetch → deduplicated transaction ingestion.",
    notes:
      "Activation requires an FIU agreement with a regulated AA, approved purpose codes, consent templates, data-retention policy and webhook verification. Until then, manual entry and CSV import are the supported ingestion paths.",
  };
}

export async function createConsentRequest(
  _request: AaConsentRequest,
): Promise<{ ok: false; reason: string }> {
  if (!getAccountAggregatorStatus().configured) {
    return {
      ok: false,
      reason:
        "Account Aggregator is not configured. Add the AA_* environment variables after completing your FIU agreement.",
    };
  }
  return {
    ok: false,
    reason:
      "The configured AA adapter has not implemented createConsentRequest yet. Implement the partner-specific signed consent API here.",
  };
}

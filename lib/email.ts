import "server-only";

export interface EmailResult {
  sent: boolean;
  skipped?: boolean;
  error?: string;
}

export async function sendEmail(input: {
  to: string;
  subject: string;
  text: string;
}): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    return { sent: false, skipped: true };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        text: input.text,
        html: `<div style="font-family:ui-sans-serif,system-ui,sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;color:#0b1526">
          <p style="font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#0a9166;font-weight:700">PaisaPulse</p>
          <h1 style="font-size:26px;line-height:1.25;margin:16px 0 8px">${escapeHtml(input.subject)}</h1>
          <div style="white-space:pre-line;font-size:15px;line-height:1.7;color:#4a5e7d">${escapeHtml(input.text)}</div>
          <p style="margin-top:32px;font-size:12px;color:#70819d">You can change notification preferences in PaisaPulse → Notifications.</p>
        </div>`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      return { sent: false, error: `Email provider returned ${response.status}` };
    }
    return { sent: true };
  } catch (error) {
    return {
      sent: false,
      error: error instanceof Error ? error.message : "Email delivery failed",
    };
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

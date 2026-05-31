import "server-only";

/**
 * Best-effort admin notification.
 *
 * No mailer credentials were provided in the spec, so by default this just logs
 * (the request is always persisted to Supabase regardless, so nothing is lost).
 * To actually send email, set RESEND_API_KEY and it will use Resend's REST API.
 */
export async function notifyAdmin(subject: string, text: string): Promise<void> {
  const to = process.env.ADMIN_NOTIFY_EMAIL || "contact@liveluxeau.com";
  const resendKey = process.env.RESEND_API_KEY;

  if (!resendKey) {
    console.info(`[notify] (email not sent — no RESEND_API_KEY) to=${to} :: ${subject}\n${text}`);
    return;
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM || "LiveLuxe Portal <portal@liveluxeau.com>",
        to: [to],
        subject,
        text,
      }),
    });
    if (!res.ok) {
      console.error("[notify] Resend error:", res.status, await res.text());
    }
  } catch (err) {
    console.error("[notify] send failed:", err);
  }
}

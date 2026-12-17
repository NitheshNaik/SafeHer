import { config } from "../config.js";

/** Sends through Brevo's HTTP API. Free hosts often block SMTP ports, so SMTP isn't used. */
export async function sendEmail({ to, subject, text, replyTo }) {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": config.email.key, "Content-Type": "application/json" },
    body: JSON.stringify({
      sender: { name: "SafeHer", email: config.email.from },
      to: [{ email: to }],
      subject,
      textContent: text,
      ...(replyTo && { replyTo: { email: replyTo } }),
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Email provider returned ${response.status}`);
}

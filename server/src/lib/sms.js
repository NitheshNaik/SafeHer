import { config } from "../config.js";

export async function sendSms(to, body) {
  const { sid, token, from } = config.twilio;
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}` },
    body: new URLSearchParams({ To: to, From: from, Body: body }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    const details = await response.json().catch(() => ({}));
    throw new Error(`Twilio ${response.status}: ${details.message ?? "unknown error"}`);
  }
}

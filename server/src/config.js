import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

// Local development reads server/.env. Hosts provide real environment variables.
dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });

const value = (name) => process.env[name]?.trim() || "";

export const config = {
  port: Number(value("PORT")) || 4000,
  production: process.env.NODE_ENV === "production",
  mongoUrl: value("MONGO_URL"),
  tokenKey: value("TOKEN_KEY"),
  gemini: { key: value("GEMINI_API_KEY"), model: value("GEMINI_MODEL") || "gemini-flash-lite-latest" },
  twilio: {
    sid: value("TWILIO_ACCOUNT_SID"),
    token: value("TWILIO_AUTH_TOKEN"),
    from: value("TWILIO_PHONE_NUMBER"),
  },
  email: {
    key: value("BREVO_API_KEY"),
    from: value("EMAIL_FROM"),
    inbox: value("CONTACT_INBOX") || value("EMAIL_FROM"),
  },
  // Used in password-reset links. Never taken from the request, which can be forged.
  appUrl: (
    value("APP_URL") ||
    value("RENDER_EXTERNAL_URL") ||
    (value("VERCEL_PROJECT_PRODUCTION_URL") && `https://${value("VERCEL_PROJECT_PRODUCTION_URL")}`) ||
    "http://localhost:5173"
  ).replace(/\/$/, ""),
};

/** Each integration is optional. The site tells visitors what is switched on. */
export function features() {
  const accounts = Boolean(config.mongoUrl && config.tokenKey);
  const email = Boolean(config.email.key && config.email.from);
  return {
    accounts,
    sms: accounts && Object.values(config.twilio).every(Boolean),
    passwordReset: accounts && email,
    contactForm: Boolean(config.mongoUrl) || email,
    aiAssistant: Boolean(config.gemini.key),
  };
}

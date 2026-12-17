import { Router } from "express";
import { config, features } from "../config.js";
import { connect } from "../db.js";
import { askGemini, offlineReply } from "../lib/assistant.js";
import { sendEmail } from "../lib/email.js";
import { limit } from "../lib/limit.js";
import { isEmail, str } from "../lib/validate.js";
import Message from "../models/Message.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.set("Cache-Control", "no-store").json({ ok: true, features: features() });
});

router.post("/chat", limit(30, 10), async (req, res) => {
  const messages = (Array.isArray(req.body.messages) ? req.body.messages : [])
    .slice(-10)
    .map((m) => ({ role: m?.role === "assistant" ? "assistant" : "user", text: str(m?.text).trim().slice(0, 1000) }))
    .filter((m) => m.text);
  while (messages[0]?.role === "assistant") messages.shift();
  const last = messages.at(-1);
  if (last?.role !== "user") return res.status(400).json({ error: "Type a message first." });

  if (features().aiAssistant) {
    try {
      return res.json({ reply: await askGemini(messages), source: "ai" });
    } catch (error) {
      console.error("Assistant fell back to built-in answers:", error.message);
    }
  }
  res.json({ reply: offlineReply(last.text), source: "built-in" });
});

router.post("/contact", limit(5, 30), async (req, res) => {
  const name = str(req.body.name).trim();
  const email = str(req.body.email).trim();
  const message = str(req.body.message).trim();
  if (!name || name.length > 60) return res.status(400).json({ error: "Enter your name, up to 60 characters." });
  if (!isEmail(email)) return res.status(400).json({ error: "Enter a valid email address." });
  if (!message || message.length > 2000) {
    return res.status(400).json({ error: "Write a message of up to 2000 characters." });
  }
  if (!features().contactForm) return res.status(503).json({ error: "The contact form isn't set up on this site." });

  // Saved and emailed, where each is configured. It counts as sent if either one worked.
  const deliveries = [];
  if (config.mongoUrl) deliveries.push(connect().then(() => Message.create({ name, email, message })));
  if (config.email.key && config.email.from) {
    deliveries.push(
      sendEmail({
        to: config.email.inbox,
        subject: `SafeHer message from ${name.replace(/\s+/g, " ")}`,
        text: `${message}\n\nFrom: ${name} <${email}>`,
        replyTo: email,
      }),
    );
  }
  const results = await Promise.allSettled(deliveries);
  results.forEach((r) => r.status === "rejected" && console.error("Contact delivery failed:", r.reason.message));
  if (!results.some((r) => r.status === "fulfilled")) {
    return res.status(502).json({ error: "Your message couldn't be sent. Please try again in a moment." });
  }
  res.status(201).json({ ok: true });
});

export default router;

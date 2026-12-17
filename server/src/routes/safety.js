import { Router } from "express";
import { composeAlert, DEFAULT_MESSAGE, parseLocation, parseSafety } from "../../../shared/sos.js";
import { features } from "../config.js";
import { requireDb } from "../db.js";
import { limit, perUser } from "../lib/limit.js";
import { requireUser } from "../lib/session.js";
import { sendSms } from "../lib/sms.js";

export const safetyOf = (user) => ({
  contacts: user.contacts.map(({ name, phone }) => ({ name, phone })),
  message: user.sosMessage || DEFAULT_MESSAGE,
});

const router = Router();

router.put("/safety", requireDb, requireUser, async (req, res) => {
  const { value, error } = parseSafety(req.body);
  if (error) return res.status(400).json({ error });
  req.user.contacts = value.contacts;
  req.user.sosMessage = value.message;
  await req.user.save();
  res.json({ safety: safetyOf(req.user) });
});

// Texts only the signed-in person's own saved contacts. The browser can't choose the recipients.
router.post("/sos", requireDb, requireUser, limit(5, 10, perUser), async (req, res) => {
  if (!features().sms) return res.status(503).json({ error: "Automatic texts aren't set up on this site." });
  const { contacts, message } = safetyOf(req.user);
  if (!contacts.length) return res.status(400).json({ error: "Add an emergency contact first." });

  const body = composeAlert(message, parseLocation(req.body));
  const results = await Promise.allSettled(contacts.map((contact) => sendSms(contact.phone, body)));
  const sent = [];
  const failed = [];
  results.forEach((result, i) => {
    if (result.status === "fulfilled") return sent.push(contacts[i].name);
    console.error("SOS text failed:", result.reason.message);
    failed.push(contacts[i].name);
  });
  if (!sent.length) return res.status(502).json({ error: "The automatic texts didn't go through." });
  res.json({ sent, failed });
});

export default router;

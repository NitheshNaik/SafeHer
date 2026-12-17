import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { Router } from "express";
import { config, features } from "../config.js";
import { requireDb } from "../db.js";
import { sendEmail } from "../lib/email.js";
import { limit } from "../lib/limit.js";
import { currentUser, endSession, requireUser, startSession } from "../lib/session.js";
import { isEmail, str } from "../lib/validate.js";
import User from "../models/User.js";
import { safetyOf } from "./safety.js";

const router = Router();
const attempts = limit(20, 15);
const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");

const profile = (user) => ({
  user: { name: user.username, email: user.email },
  safety: safetyOf(user),
});

function passwordError(password) {
  if (password.length < 8) return "Use at least 8 characters for your password.";
  // bcrypt ignores everything after 72 bytes.
  if (Buffer.byteLength(password) > 72) return "That password is too long. Use 72 characters or fewer.";
  return null;
}

router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// Visitors who aren't signed in are normal here, so this answers 200 with user: null.
router.get(
  "/me",
  (req, res, next) => (req.cookies.token && features().accounts ? next() : res.json({ user: null })),
  requireDb,
  async (req, res) => {
    const user = await currentUser(req);
    if (!user) endSession(res);
    res.json(user ? profile(user) : { user: null });
  },
);

router.post("/logout", (_req, res) => {
  endSession(res);
  res.json({ ok: true });
});

router.use((_req, res, next) =>
  features().accounts ? next() : res.status(503).json({ error: "Accounts aren't set up on this site." }),
);
router.use(requireDb);

router.post("/signup", attempts, async (req, res) => {
  const name = str(req.body.name).trim();
  const email = str(req.body.email).trim().toLowerCase();
  const password = str(req.body.password);
  if (!name || name.length > 60) return res.status(400).json({ error: "Enter your name, up to 60 characters." });
  if (!isEmail(email)) return res.status(400).json({ error: "Enter a valid email address." });
  const problem = passwordError(password);
  if (problem) return res.status(400).json({ error: problem });

  const taken = { error: "An account with this email already exists. Try signing in." };
  if (await User.exists({ email })) return res.status(409).json(taken);
  try {
    const user = await User.create({ username: name, email, password: await bcrypt.hash(password, 12) });
    startSession(res, user);
    res.status(201).json(profile(user));
  } catch (error) {
    if (error.code !== 11000) throw error; // Two sign-ups with the same email at once.
    res.status(409).json(taken);
  }
});

router.post("/login", attempts, async (req, res) => {
  const email = str(req.body.email).trim().toLowerCase();
  const user = isEmail(email) && (await User.findOne({ email }).select("+password"));
  if (!user || !(await bcrypt.compare(str(req.body.password), user.password))) {
    return res.status(401).json({ error: "That email and password don't match." });
  }
  startSession(res, user);
  res.json(profile(user));
});

router.delete("/me", attempts, requireUser, async (req, res) => {
  const user = await User.findById(req.user.id).select("+password");
  if (!user || !(await bcrypt.compare(str(req.body.password), user.password))) {
    return res.status(403).json({ error: "That password isn't right." });
  }
  await user.deleteOne();
  endSession(res);
  res.json({ ok: true });
});

router.post("/forgot-password", limit(5, 15), async (req, res) => {
  if (!features().passwordReset) {
    return res.status(503).json({ error: "Password reset emails aren't set up on this site." });
  }
  const email = str(req.body.email).trim().toLowerCase();
  if (!isEmail(email)) return res.status(400).json({ error: "Enter a valid email address." });

  const user = await User.findOne({ email });
  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    user.resetHash = sha256(token);
    user.resetExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();
    try {
      await sendEmail({
        to: email,
        subject: "Reset your SafeHer password",
        text: `Use this link within one hour to choose a new password:\n\n${config.appUrl}/reset-password#${token}\n\nIf you didn't ask for this, you can ignore this email.`,
      });
    } catch (error) {
      // Same answer either way, so this can't be used to find out who has an account.
      console.error("Reset email failed:", error.message);
    }
  }
  res.json({ ok: true });
});

router.post("/reset-password", attempts, async (req, res) => {
  const token = str(req.body.token);
  const password = str(req.body.password);
  const problem = passwordError(password);
  if (problem) return res.status(400).json({ error: problem });

  const user = token && (await User.findOne({ resetHash: sha256(token), resetExpires: { $gt: new Date() } }));
  if (!user) return res.status(400).json({ error: "This link has expired or was already used. Request a new one." });
  user.password = await bcrypt.hash(password, 12);
  user.resetHash = undefined;
  user.resetExpires = undefined;
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();
  startSession(res, user);
  res.json(profile(user));
});

export default router;

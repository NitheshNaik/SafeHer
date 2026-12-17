import jwt from "jsonwebtoken";
import { config } from "../config.js";
import User from "../models/User.js";

const DAYS = 3;
const cookie = () => ({ httpOnly: true, sameSite: "lax", secure: config.production, path: "/" });

export function startSession(res, user) {
  const token = jwt.sign({ id: user.id, v: user.tokenVersion ?? 0 }, config.tokenKey, { expiresIn: `${DAYS}d` });
  res.cookie("token", token, { ...cookie(), maxAge: DAYS * 24 * 60 * 60 * 1000 });
}

export const endSession = (res) => res.clearCookie("token", cookie());

export async function currentUser(req) {
  const token = req.cookies.token;
  if (!token || !config.tokenKey) return null;
  let data;
  try {
    data = jwt.verify(token, config.tokenKey, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
  const user = await User.findById(data.id);
  return user && (user.tokenVersion ?? 0) === (data.v ?? 0) ? user : null;
}

export async function requireUser(req, res, next) {
  req.user = await currentUser(req);
  if (!req.user) return res.status(401).json({ error: "Please sign in first." });
  next();
}

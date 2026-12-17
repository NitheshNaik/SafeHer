import { ipKeyGenerator, rateLimit } from "express-rate-limit";

/** Counts are kept in memory, so on serverless hosts they apply per running instance. */
export const limit = (max, minutes, options = {}) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    limit: max,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many attempts. Please wait a few minutes and try again." },
    ...options,
  });

export const perUser = { keyGenerator: (req) => req.user?.id ?? ipKeyGenerator(req.ip) };

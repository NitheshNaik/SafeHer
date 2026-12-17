import cookieParser from "cookie-parser";
import express from "express";
import authRoutes from "./routes/auth.js";
import publicRoutes from "./routes/public.js";
import safetyRoutes from "./routes/safety.js";

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1); // Vercel and Render both sit one proxy in front.
app.use(express.json({ limit: "32kb" }));
app.use(cookieParser());
app.use((req, _res, next) => {
  if (typeof req.body !== "object" || req.body === null) req.body = {};
  next();
});

app.use("/api", publicRoutes);
app.use("/api/auth", authRoutes);
app.use("/api", safetyRoutes);
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found." }));

app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status >= 400 && error.status < 500 ? error.status : 500;
  if (status === 500) console.error(error);
  res.status(status).json({ error: status === 500 ? "Something went wrong. Please try again." : "Invalid request." });
});

export default app;

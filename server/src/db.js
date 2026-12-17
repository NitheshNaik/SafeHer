import mongoose from "mongoose";
import { config } from "./config.js";

let connecting;

/** Connects once and reuses the connection, including across warm serverless calls. */
export async function connect() {
  if (mongoose.connection.readyState === 1) return;
  connecting ??= mongoose
    .connect(config.mongoUrl, { serverSelectionTimeoutMS: 8000, maxPoolSize: 5 })
    .finally(() => {
      connecting = undefined;
    });
  await connecting;
}

export async function requireDb(_req, res, next) {
  if (!config.mongoUrl) return res.status(503).json({ error: "Accounts aren't set up on this site." });
  try {
    await connect();
  } catch (error) {
    console.error("Database unavailable:", error.message);
    return res.status(503).json({ error: "We can't reach the database right now. Please try again shortly." });
  }
  next();
}

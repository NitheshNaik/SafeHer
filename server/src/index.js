// Single-process server for local use, Render, Railway, Fly and similar hosts:
// the API plus the built site. Vercel uses api/index.js instead.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import api from "./app.js";
import { config, features } from "./config.js";

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const dist = path("../../frontend/dist");

const server = express();
server.disable("x-powered-by");

// Security headers live in vercel.json so every host sends the same ones.
const { headers } = JSON.parse(readFileSync(path("../../vercel.json"), "utf8"));
const common = headers.find((rule) => rule.source === "/(.*)").headers;
server.use((_req, res, next) => {
  for (const { key, value } of common) res.set(key, value);
  next();
});

server.use((req, res, next) => (/^\/api(\/|$)/.test(req.path) ? api(req, res, next) : next()));

if (existsSync(dist)) {
  server.use("/assets", express.static(`${dist}/assets`, { immutable: true, maxAge: "1y" }), (_req, res) =>
    res.sendStatus(404),
  );
  server.use(express.static(dist));
  server.get("/{*path}", (_req, res) => res.sendFile("index.html", { root: dist }));
}

// Express 5 passes startup errors, such as a port already in use, to this callback.
server.listen(config.port, (error) => {
  if (error) {
    console.error(`SafeHer couldn't start: ${error.message}`);
    process.exit(1);
  }
  console.log(`SafeHer is running on http://localhost:${config.port}`);
  const off = Object.entries(features())
    .filter(([, on]) => !on)
    .map(([name]) => name);
  if (off.length) console.log(`Not configured: ${off.join(", ")}. See server/.env.example.`);
});

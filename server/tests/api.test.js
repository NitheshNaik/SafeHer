// Runs against a throwaway in-memory MongoDB. Twilio, Brevo and Gemini are faked.
import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";

const realFetch = globalThis.fetch;
let mongo, server, base, config, User;
let outside = [];
let respond;

before(async () => {
  mongo = await MongoMemoryServer.create();
  // Set before the app loads. dotenv never overrides these, so a real .env can't leak into tests.
  Object.assign(process.env, {
    NODE_ENV: "test",
    MONGO_URL: mongo.getUri("safeher"),
    TOKEN_KEY: "test-key",
    TWILIO_ACCOUNT_SID: "AC1",
    TWILIO_AUTH_TOKEN: "secret",
    TWILIO_PHONE_NUMBER: "+15550001111",
    GEMINI_API_KEY: "gemini-key",
    GEMINI_MODEL: "",
    BREVO_API_KEY: "brevo-key",
    EMAIL_FROM: "site@example.com",
    CONTACT_INBOX: "",
    APP_URL: "https://safeher.test/",
  });
  globalThis.fetch = async (url, options = {}) => {
    outside.push({ url: String(url), options });
    return respond(String(url), options);
  };
  ({ config } = await import("../src/config.js"));
  ({ default: User } = await import("../src/models/User.js"));
  const { default: app } = await import("../../api/index.js"); // The same entry Vercel uses.
  // A different address per test, so rate limits don't carry over.
  server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  base = `http://127.0.0.1:${server.address().port}/api`;
}, { timeout: 600000 });

after(async () => {
  globalThis.fetch = realFetch;
  server?.close();
  server?.closeAllConnections();
  await mongoose.disconnect();
  await mongo?.stop();
});

let address = 0;
beforeEach(() => {
  address += 1;
  outside = [];
  respond = () => Response.json({});
});

function client() {
  let cookie = "";
  return async (method, path, body) => {
    const response = await realFetch(base + path, {
      method,
      headers: { "Content-Type": "application/json", "X-Forwarded-For": `10.0.0.${address}`, cookie },
      body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    });
    const set = response.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    return { status: response.status, data: await response.json(), set };
  };
}

const person = (email) => ({ name: "Asha", email, password: "correct horse" });
const contacts = [{ name: "Mum", phone: "9876543210" }, { name: "Ravi", phone: "+14155550100" }];

test("health lists features without exposing settings", async () => {
  const { data } = await client()("GET", "/health");
  assert.deepEqual(data, {
    ok: true,
    features: { accounts: true, sms: true, passwordReset: true, contactForm: true, aiAssistant: true },
  });
});

test("sign up, sign in, sign out", async () => {
  const call = client();
  const created = await call("POST", "/auth/signup", person(" Asha@Example.com "));
  assert.equal(created.status, 201);
  assert.deepEqual(created.data.user, { name: "Asha", email: "asha@example.com" });
  assert.ok(!JSON.stringify(created.data).includes("$2"), "the password hash must not be returned");
  assert.match(created.set, /HttpOnly/);
  assert.match(created.set, /SameSite=Lax/);
  assert.equal((await call("GET", "/auth/me")).data.user.name, "Asha");
  await call("POST", "/auth/logout");
  assert.equal((await call("GET", "/auth/me")).data.user, null);

  assert.equal((await client()("POST", "/auth/signup", person("ASHA@example.com"))).status, 409);
  assert.equal((await call("POST", "/auth/login", { email: "asha@example.com", password: "nope" })).status, 401);
  assert.equal((await call("POST", "/auth/login", person("asha@example.com"))).status, 200);
});

test("bad input is refused", async () => {
  const call = client();
  for (const change of [{ name: "" }, { email: "nope" }, { password: "short" }, { password: "x".repeat(73) }]) {
    assert.equal((await call("POST", "/auth/signup", { ...person("bad@example.com"), ...change })).status, 400);
  }
  const injection = { email: { $ne: null }, password: { $ne: null } };
  assert.equal((await call("POST", "/auth/login", injection)).status, 401);
  assert.equal((await call("POST", "/auth/login", "{broken")).status, 400);
  assert.equal((await call("POST", "/auth/login")).status, 401);
  assert.equal((await call("GET", "/nothing")).status, 404);
});

test("accounts from the first version can still sign in", async () => {
  const { default: bcrypt } = await import("bcryptjs");
  await User.collection.insertOne({
    email: "old@example.com", username: "Old", password: await bcrypt.hash("correct horse", 4), createdAt: new Date(),
  });
  const { status, data } = await client()("POST", "/auth/login", person("old@example.com"));
  assert.equal(status, 200);
  assert.deepEqual(data.safety.contacts, []);
});

test("SOS texts only saved contacts, and reports who was missed", async () => {
  const call = client();
  assert.equal((await call("POST", "/sos", { lat: 1, lng: 2 })).status, 401);
  assert.equal((await call("PUT", "/safety", { contacts, message: "" })).status, 401);
  await call("POST", "/auth/signup", person("sos@example.com"));
  assert.equal((await call("POST", "/sos", {})).status, 400);
  assert.equal((await call("PUT", "/safety", { contacts: [{ name: "X", phone: "1" }], message: "" })).status, 400);
  const saved = await call("PUT", "/safety", { contacts, message: "Help! [Current Location]" });
  assert.equal(saved.data.safety.contacts[0].phone, "+919876543210");

  respond = (_url, { body }) =>
    body.get("To") === "+919876543210" ? Response.json({}) : Response.json({ message: "unverified" }, { status: 400 });
  const { status, data } = await call("POST", "/sos", { lat: 0, lng: 77.5, to: "+10000000000" });
  assert.equal(status, 200);
  assert.deepEqual(data, { sent: ["Mum"], failed: ["Ravi"] });
  assert.deepEqual(outside.map((o) => o.options.body.get("To")), ["+919876543210", "+14155550100"]);
  assert.equal(outside[0].options.body.get("Body"), "Help! https://maps.google.com/?q=0.000000,77.500000");

  respond = () => Response.json({}, { status: 500 });
  assert.equal((await call("POST", "/sos", {})).status, 502);
});

test("password reset works once and signs out other sessions", async () => {
  const other = client();
  await other("POST", "/auth/signup", person("reset@example.com"));
  const call = client();
  assert.equal((await call("POST", "/auth/forgot-password", { email: "nobody@example.com" })).status, 200);
  assert.equal(outside.length, 0);
  assert.equal((await call("POST", "/auth/forgot-password", { email: "reset@example.com" })).status, 200);
  const mail = JSON.parse(outside[0].options.body);
  assert.deepEqual(mail.to, [{ email: "reset@example.com" }]);
  const token = mail.textContent.match(/https:\/\/safeher\.test\/reset-password#([0-9a-f]{64})/)[1];

  assert.equal((await call("POST", "/auth/reset-password", { token: "wrong", password: "a new password" })).status, 400);
  assert.equal((await call("POST", "/auth/reset-password", { token, password: "a new password" })).status, 200);
  assert.equal((await call("POST", "/auth/reset-password", { token, password: "another password" })).status, 400);
  assert.equal((await other("GET", "/auth/me")).data.user, null);
  assert.equal((await call("GET", "/auth/me")).data.user.email, "reset@example.com");
});

test("deleting an account needs the password", async () => {
  const call = client();
  await call("POST", "/auth/signup", person("gone@example.com"));
  assert.equal((await call("DELETE", "/auth/me", { password: "wrong" })).status, 403);
  assert.equal((await call("DELETE", "/auth/me", { password: "correct horse" })).status, 200);
  assert.equal(await User.countDocuments({ email: "gone@example.com" }), 0);
});

test("the assistant uses Gemini, and falls back when it fails", async () => {
  const call = client();
  respond = () => Response.json({ candidates: [{ content: { parts: [{ text: " Hi there " }] } }] });
  const messages = [{ role: "assistant", text: "x" }, { role: "user", text: "Hello" }];
  assert.deepEqual((await call("POST", "/chat", { messages })).data, { reply: "Hi there", source: "ai" });
  assert.ok(!outside[0].url.includes("gemini-key"), "the key belongs in a header, not the address");
  assert.equal(JSON.parse(outside[0].options.body).contents.length, 1);

  respond = () => Response.json({}, { status: 429 });
  const ask = async (text) => (await call("POST", "/chat", { messages: [{ role: "user", text }] })).data;
  assert.equal((await ask("My husband beats me")).source, "built-in");
  assert.match((await ask("My husband beats me")).reply, /181/);
  assert.match((await ask("someone is following me")).reply, /112/);
  assert.match((await ask("i want to end my life")).reply, /14416/);
  assert.match((await ask("my boss is harassing me")).reply, /Internal Committee/);
  assert.match((await ask("what is this")).reply, /tell me a little more/);
  assert.equal((await call("POST", "/chat", { messages: [] })).status, 400);
  assert.equal((await call("POST", "/chat", {})).status, 400);
});

test("contact messages are stored even if the email fails", async () => {
  const call = client();
  respond = () => Response.json({}, { status: 500 });
  const message = { name: "Asha", email: "a@example.com", message: "Hello" };
  assert.equal((await call("POST", "/contact", message)).status, 201);
  assert.equal(await mongoose.connection.collection("messages").countDocuments(), 1);
  assert.equal((await call("POST", "/contact", { ...message, message: " " })).status, 400);
});

test("repeated sign-in attempts are slowed down", async () => {
  const call = client();
  const statuses = [];
  for (let i = 0; i < 21; i++) statuses.push((await call("POST", "/auth/login", { email: "x" })).status);
  assert.equal(statuses.at(-2), 401);
  assert.equal(statuses.at(-1), 429);
});

test("without any settings, the site still answers", async () => {
  const before = { ...config };
  Object.assign(config, { mongoUrl: "", tokenKey: "", gemini: { key: "" }, twilio: { sid: "" }, email: { key: "" } });
  try {
    const call = client();
    assert.ok(Object.values((await call("GET", "/health")).data.features).every((on) => on === false));
    assert.deepEqual((await call("GET", "/auth/me")).data, { user: null });
    assert.equal((await call("POST", "/auth/login", person("a@example.com"))).status, 503);
    assert.equal((await call("POST", "/contact", { name: "A", email: "a@b.co", message: "x" })).status, 503);
    const chat = await call("POST", "/chat", { messages: [{ role: "user", text: "hello" }] });
    assert.equal(chat.data.source, "built-in");
  } finally {
    Object.assign(config, before);
  }
});

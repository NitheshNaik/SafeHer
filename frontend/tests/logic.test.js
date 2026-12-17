import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  composeAlert, DEFAULT_MESSAGE, normalisePhone, parseLocation, parseSafety,
} from "../../shared/sos.js";
import { bandIndex, bmiOf, fromFeet, healthyWeights, STANDARDS, toFeet } from "../src/lib/bmi.js";
import { classify, readModel, toGrey } from "../src/lib/classifier.js";
import { searchLaws } from "../src/lib/laws.js";
import { smsLink, whatsappLink } from "../src/lib/links.js";
import { mergeSafety } from "../src/lib/merge.js";

const read = (path) => readFileSync(new URL(path, import.meta.url));

test("phone numbers are normalised, and bad ones rejected", () => {
  for (const input of ["98765 43210", "09876543210", "+91 98765-43210", "919876543210", "0091 9876543210"]) {
    assert.equal(normalisePhone(input), "+919876543210", input);
  }
  assert.equal(normalisePhone("+1 (415) 555-0100"), "+14155550100");
  for (const input of ["", "12345", "call me", "1234567890", "+0123456789", null, {}]) {
    assert.equal(normalisePhone(input), null, String(input));
  }
});

test("alerts always include a location line", () => {
  const place = { lat: 12.9716, lng: 77.5946 };
  assert.match(composeAlert(DEFAULT_MESSAGE, place), /maps\.google\.com\/\?q=12\.971600,77\.594600$/);
  assert.match(composeAlert("Help", place), /^Help\nMy location: https/);
  assert.match(composeAlert("Help", null), /location unavailable/);
  assert.ok(!composeAlert("  ", place).includes("[Current Location]"));
});

test("a coordinate of zero is valid, and nonsense isn't", () => {
  assert.deepEqual(parseLocation({ lat: 0, lng: 0 }), { lat: 0, lng: 0 });
  for (const bad of [{ lat: 91, lng: 0 }, { lat: "1", lng: 2 }, { lat: NaN, lng: 0 }, null, {}]) {
    assert.equal(parseLocation(bad), null);
  }
});

test("safety settings are validated and de-duplicated", () => {
  const contact = { name: " Asha ", phone: "9876543210", extra: 1 };
  assert.deepEqual(parseSafety({ contacts: [contact, contact], message: "" }).value, {
    contacts: [{ name: "Asha", phone: "+919876543210" }],
    message: DEFAULT_MESSAGE,
  });
  assert.ok(parseSafety({ contacts: Array(6).fill(contact), message: "" }).error);
  assert.ok(parseSafety({ contacts: [{ name: "", phone: "9876543210" }], message: "" }).error);
  assert.ok(parseSafety(null).error);
});

test("signing in keeps contacts from both the device and the account", () => {
  const a = { name: "A", phone: "+1" };
  const b = { name: "B", phone: "+2" };
  const merged = mergeSafety({ contacts: [a, b], message: "mine" }, { contacts: [{ ...a, name: "Old A" }], message: DEFAULT_MESSAGE });
  assert.deepEqual(merged, { contacts: [{ name: "Old A", phone: "+1" }, b], message: "mine" });
});

test("message links encode their text", () => {
  assert.equal(smsLink(["+911", "+912"], "a & b"), "sms:+911,+912?body=a%20%26%20b");
  assert.equal(smsLink(["+911"], "x", true), "sms:+911&body=x");
  assert.equal(whatsappLink("+911", "a b"), "https://wa.me/911?text=a%20b");
});

test("BMI values, bands and unit conversion", () => {
  assert.equal(bmiOf(170, 68), 23.5);
  const name = (bmi, standard) => STANDARDS[standard].bands[bandIndex(bmi, STANDARDS[standard].bands)].name;
  assert.equal(name(18.4, "who"), "Underweight");
  assert.equal(name(18.5, "who"), "Healthy range");
  assert.equal(name(24.9, "who"), "Healthy range");
  assert.equal(name(25, "who"), "Overweight");
  assert.equal(name(30, "who"), "Obesity");
  assert.equal(name(23, "asian"), "Increased risk");
  assert.equal(name(27.5, "asian"), "High risk");
  for (let inches = 48; inches < 84; inches++) {
    const { ft, in: rest } = toFeet(inches * 2.54);
    assert.ok(rest < 12);
    assert.equal(ft * 12 + rest, inches);
    assert.equal(Math.round(fromFeet(ft, rest) / 2.54), inches);
  }
  const [low, high] = healthyWeights(170, STANDARDS.who.bands);
  assert.ok(Math.abs(low - 53.5) < 0.1 && Math.abs(high - 72) < 0.1);
});

test("law search matches every word within the chosen topic", () => {
  assert.ok(searchLaws("dowry").length >= 2);
  assert.ok(searchLaws("", "Work").every((law) => law.category === "Work"));
  assert.equal(searchLaws("dowry", "Work").length, 0);
});

test("the browser model gives the same answers as PyTorch", () => {
  const manifest = JSON.parse(read("../public/model/ultrasound.json"));
  const file = read("../public/model/ultrasound.bin");
  const model = readModel(manifest, file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
  for (const { pixels, probability, distance } of JSON.parse(read("./fixtures/ultrasound.json"))) {
    const result = classify(model, pixels);
    assert.ok(Math.abs(result.probability - probability) < 1e-4, `${result.probability} vs ${probability}`);
    assert.ok(Math.abs(result.distance - distance) < 1e-2, `${result.distance} vs ${distance}`);
  }
  for (const fill of [0, 128, 255]) {
    assert.equal(classify(model, new Uint8Array(64 * 64).fill(fill)).familiar, false);
  }
  assert.throws(() => readModel(manifest, new ArrayBuffer(8)));
});

test("colourfulness separates photos from scans", () => {
  assert.equal(toGrey(Uint8ClampedArray.of(90, 90, 90, 255)).colour, 0);
  assert.equal(toGrey(Uint8ClampedArray.of(200, 100, 50, 255)).colour, 150);
});

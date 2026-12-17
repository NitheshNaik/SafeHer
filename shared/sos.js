// Rules shared by the browser and the API, so both build the same alert.

export const MAX_CONTACTS = 5;
export const MAX_MESSAGE = 300;
export const LOCATION_TAG = "[Current Location]";
export const DEFAULT_MESSAGE =
  `I am in an emergency and need help immediately. My location: ${LOCATION_TAG}`;

/** Returns the number as +<country><number>, or null. Bare 10-digit numbers are read as Indian mobiles. */
export function normalisePhone(input) {
  if (typeof input !== "string" || /[^\d\s()+.-]/.test(input)) return null;
  let phone = input.replace(/[\s().-]/g, "");
  if (/^0?[6-9]\d{9}$/.test(phone)) phone = `+91${phone.slice(-10)}`;
  else if (/^91[6-9]\d{9}$/.test(phone)) phone = `+${phone}`;
  else if (phone.startsWith("00")) phone = `+${phone.slice(2)}`;
  return /^\+[1-9]\d{7,14}$/.test(phone) ? phone : null;
}

/** Accepts {lat, lng} and returns clean numbers, or null. Zero is a valid coordinate. */
export function parseLocation(value) {
  const { lat, lng } = value ?? {};
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return null;
  return { lat, lng };
}

export const mapsLink = ({ lat, lng }) =>
  `https://maps.google.com/?q=${lat.toFixed(6)},${lng.toFixed(6)}`;

export function composeAlert(message, location) {
  const text = message.trim() || DEFAULT_MESSAGE;
  const place = location ? mapsLink(location) : "(location unavailable)";
  return text.includes(LOCATION_TAG)
    ? text.replaceAll(LOCATION_TAG, place)
    : `${text}\nMy location: ${place}`;
}

/** Validates contacts and the message. Returns {value} or {error}. */
export function parseSafety(body) {
  const { contacts, message } = body ?? {};
  if (!Array.isArray(contacts) || typeof message !== "string") return { error: "Invalid safety settings." };
  if (contacts.length > MAX_CONTACTS) return { error: `You can save up to ${MAX_CONTACTS} contacts.` };
  if (message.length > MAX_MESSAGE) return { error: `Keep the message under ${MAX_MESSAGE} characters.` };
  const seen = new Set();
  const clean = [];
  for (const contact of contacts) {
    const name = typeof contact?.name === "string" ? contact.name.trim() : "";
    const phone = normalisePhone(contact?.phone);
    if (!name || name.length > 60) return { error: "Each contact needs a name of up to 60 characters." };
    if (!phone) return { error: `The phone number for ${name} doesn't look right.` };
    if (seen.has(phone)) continue;
    seen.add(phone);
    clean.push({ name, phone });
  }
  return { value: { contacts: clean, message: message.trim() || DEFAULT_MESSAGE } };
}

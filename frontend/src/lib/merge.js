import { DEFAULT_MESSAGE, MAX_CONTACTS } from "../../../shared/sos.js";

/** Combines what a visitor saved before signing in with what their account already has. */
export function mergeSafety(local, account) {
  const known = new Set(account.contacts.map((contact) => contact.phone));
  return {
    contacts: [...account.contacts, ...local.contacts.filter((c) => !known.has(c.phone))].slice(0, MAX_CONTACTS),
    message: account.message !== DEFAULT_MESSAGE ? account.message : local.message,
  };
}

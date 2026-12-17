/** Anything that isn't a string becomes "", which also blocks query objects like {"$ne": null}. */
export const str = (value) => (typeof value === "string" ? value : "");

export const isEmail = (value) => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

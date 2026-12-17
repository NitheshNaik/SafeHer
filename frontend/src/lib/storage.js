// localStorage can be full, blocked or hold old data. None of that should break the page.
export function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(`safeher.${key}`)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    if (value === undefined) localStorage.removeItem(`safeher.${key}`);
    else localStorage.setItem(`safeher.${key}`, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

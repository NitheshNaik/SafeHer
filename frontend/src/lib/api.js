/** Calls the API. Throws an Error whose message is safe to show to the visitor. */
export async function api(path, { method = "GET", body, timeout = 20000 } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body && { "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    });
  } catch {
    throw new Error("We couldn't reach SafeHer. Check your connection and try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const error = new Error(data?.error ?? "Something went wrong. Please try again.");
    error.status = response.status;
    throw error;
  }
  return data;
}

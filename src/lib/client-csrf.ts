export async function csrfHeaders(): Promise<Record<string, string>> {
  const res = await fetch("/api/csrf", { credentials: "same-origin" });
  const payload = await res.json() as { token: string };
  return { "content-type": "application/json", "x-csrf-token": payload.token };
}

export async function csrfFetch(url: string, init: RequestInit = {}) {
  const headers = await csrfHeaders();
  const merged = new Headers(init.headers);
  for (const [key, value] of Object.entries(headers)) {
    if (key === "content-type" && init.body instanceof FormData) continue;
    merged.set(key, value);
  }
  return fetch(url, { ...init, headers: merged, credentials: "same-origin" });
}

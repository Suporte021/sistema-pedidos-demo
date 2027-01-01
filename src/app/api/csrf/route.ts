import { cookies } from "next/headers";
import { CSRF_COOKIE, csrfCookieHeader, newCsrfToken } from "@/lib/csrf";

export async function GET() {
  const store = await cookies();
  const existing = store.get(CSRF_COOKIE)?.value;
  const token = existing && /^[a-f0-9]{48}$/.test(existing) ? existing : newCsrfToken();
  return Response.json(
    { token },
    { headers: { "set-cookie": csrfCookieHeader(token), "cache-control": "no-store" } },
  );
}

import { clearSessionCookieHeader } from "@/lib/auth";
import { csrfOk, sameOriginWrite } from "@/lib/csrf";

export async function POST(request: Request) {
  if (!sameOriginWrite(request) || !csrfOk(request)) {
    return Response.json({ error: "Ação recusada." }, { status: 403 });
  }
  return Response.json({ ok: true }, { headers: { "set-cookie": clearSessionCookieHeader() } });
}

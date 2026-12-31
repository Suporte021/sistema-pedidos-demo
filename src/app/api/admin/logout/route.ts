import { clearSessionCookieHeader, sameOriginWrite } from "@/lib/auth";

export async function POST(request: Request) {
  if (!sameOriginWrite(request)) {
    return Response.json({ error: "Ação recusada." }, { status: 403 });
  }
  return Response.json({ ok: true }, { headers: { "set-cookie": clearSessionCookieHeader() } });
}

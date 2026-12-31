import { adminPassword, createSessionCookie, passwordMatches, sameOriginWrite, sessionCookieHeader } from "@/lib/auth";

export async function POST(request: Request) {
  if (!sameOriginWrite(request)) {
    return Response.json({ error: "Ação recusada." }, { status: 403 });
  }
  if (!adminPassword()) {
    return Response.json({ error: "A senha do painel ainda não foi configurada." }, { status: 503 });
  }
  let password = "";
  try {
    const body = (await request.json()) as { password?: string };
    password = String(body.password ?? "");
  } catch {
    return Response.json({ error: "Não foi possível entrar." }, { status: 400 });
  }
  if (!passwordMatches(password)) {
    return Response.json({ error: "Senha incorreta." }, { status: 401 });
  }
  const token = await createSessionCookie();
  return Response.json(
    { ok: true },
    { headers: { "set-cookie": sessionCookieHeader(token), "cache-control": "no-store" } },
  );
}

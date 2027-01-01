import { createSessionCookie, localDemoLogin, sessionCookieHeader, storeLogin, superAdminPassword, superLogin } from "@/lib/auth";
import { csrfCookieHeader, csrfOk, newCsrfToken, sameOriginWrite } from "@/lib/csrf";
import { clientIp, recordLoginAttempt, tooManyLogins } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!sameOriginWrite(request) || !csrfOk(request)) {
    return Response.json({ error: "Ação recusada." }, { status: 403 });
  }
  const ip = clientIp(request);
  let body: { password?: string; user?: string; slug?: string; role?: string } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Não foi possível entrar." }, { status: 400 });
  }
  const role = body.role === "super" ? "super" : "store";
  const slug = String(body.slug ?? "sabor-da-chapada");
  const bucket = `${role}:${slug}:${ip}`;
  if (await tooManyLogins(bucket)) {
    return Response.json({ error: "Muitas tentativas. Espere alguns minutos." }, { status: 429 });
  }
  const user = String(body.user ?? (role === "super" ? "admin" : "dono"));
  const password = String(body.password ?? "");

  if (role === "super") {
    if (!superAdminPassword()) {
      return Response.json({ error: "A senha do administrador ainda não foi configurada." }, { status: 503 });
    }
    if (!superLogin(user, password)) {
      await recordLoginAttempt(bucket);
      return Response.json({ error: "Usuário ou senha incorretos." }, { status: 401 });
    }
    const token = await createSessionCookie({ role: "super" });
    const csrf = newCsrfToken();
    return Response.json(
      { ok: true },
      { headers: [["set-cookie", sessionCookieHeader(token)], ["set-cookie", csrfCookieHeader(csrf)], ["cache-control", "no-store"]] },
    );
  }

  const store = await storeLogin(slug, user, password);
  if (!store) {
    await recordLoginAttempt(bucket);
    return Response.json({ error: "Usuário ou senha incorretos." }, { status: 401 });
  }
  const token = await createSessionCookie({ role: "store", storeId: store.storeId, slug: store.slug });
  const csrf = newCsrfToken();
  void localDemoLogin;
  return Response.json(
    { ok: true },
    { headers: [["set-cookie", sessionCookieHeader(token)], ["set-cookie", csrfCookieHeader(csrf)], ["cache-control", "no-store"]] },
  );
}

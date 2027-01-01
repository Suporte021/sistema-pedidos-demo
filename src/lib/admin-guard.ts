import { requestSession, type Session } from "./auth";
import { csrfOk, sameOriginWrite } from "./csrf";

export async function requireStoreAdmin(
  request: Request,
  slug: string,
  write = false,
): Promise<{ session: Extract<Session, { role: "store" | "super" }>; storeId: number } | Response> {
  if (write && (!sameOriginWrite(request) || !csrfOk(request))) {
    return Response.json({ error: "Ação recusada." }, { status: 403 });
  }
  const session = await requestSession(request);
  if (!session) return Response.json({ error: "Entre no painel para continuar." }, { status: 401 });
  if (session.role === "super") {
    const { getStoreBySlug } = await import("./store");
    const store = await getStoreBySlug(slug);
    if (!store) return Response.json({ error: "Loja não encontrada." }, { status: 404 });
    return { session, storeId: store.id };
  }
  if (session.slug !== slug) {
    return Response.json({ error: "Esta conta não entra neste painel." }, { status: 403 });
  }
  return { session, storeId: session.storeId };
}

export async function requireSuperAdmin(request: Request, write = false): Promise<Response | null> {
  if (write && (!sameOriginWrite(request) || !csrfOk(request))) {
    return Response.json({ error: "Ação recusada." }, { status: 403 });
  }
  const session = await requestSession(request);
  if (!session || session.role !== "super") {
    return Response.json({ error: "Entre como administrador da plataforma." }, { status: 401 });
  }
  return null;
}

export function guardFailed(value: unknown): value is Response {
  return value instanceof Response;
}

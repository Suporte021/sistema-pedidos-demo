import { guardFailed, requireStoreAdmin } from "@/lib/admin-guard";
import { sql } from "@/lib/db";
import { getStoreById } from "@/lib/store";

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const auth = await requireStoreAdmin(request, slug);
  if (guardFailed(auth)) return auth;
  const store = await getStoreById(auth.storeId);
  if (!store) return Response.json({ error: "Loja não encontrada." }, { status: 404 });
  if (store.kind === "reservations") {
    const reservations = await sql("select * from reservations where store_id = $1 order by created_at desc limit 200", [store.id]);
    return Response.json({ kind: store.kind, items: reservations }, { headers: { "cache-control": "private, no-store" } });
  }
  const appointments = await sql("select * from appointments where store_id = $1 order by starts_at desc limit 200", [store.id]);
  return Response.json({ kind: store.kind, items: appointments }, { headers: { "cache-control": "private, no-store" } });
}

export async function PATCH(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const auth = await requireStoreAdmin(request, slug, true);
  if (guardFailed(auth)) return auth;
  const store = await getStoreById(auth.storeId);
  if (!store) return Response.json({ error: "Loja não encontrada." }, { status: 404 });
  const body = (await request.json()) as { id?: number; status?: string };
  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Pedido inválido." }, { status: 400 });
  if (store.kind === "reservations") {
    const allowed = ["pendente", "confirmada", "recusada", "cancelada"];
    if (!allowed.includes(String(body.status))) return Response.json({ error: "Status inválido." }, { status: 400 });
    await sql("update reservations set status = $3, updated_at = now() where id = $1 and store_id = $2", [id, store.id, body.status]);
    return Response.json({ ok: true });
  }
  const allowed = ["pendente", "confirmado", "recusado", "cancelado", "concluido"];
  if (!allowed.includes(String(body.status))) return Response.json({ error: "Status inválido." }, { status: 400 });
  await sql("update appointments set status = $3, updated_at = now() where id = $1 and store_id = $2", [id, store.id, body.status]);
  return Response.json({ ok: true });
}

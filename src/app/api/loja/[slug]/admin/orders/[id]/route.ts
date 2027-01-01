import { guardFailed, requireStoreAdmin } from "@/lib/admin-guard";
import { sql } from "@/lib/db";
import type { OrderStatus } from "@/lib/types";

const STATUSES: OrderStatus[] = ["recebido", "em_preparo", "saiu_para_entrega", "entregue", "cancelado"];

export async function PATCH(request: Request, context: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await context.params;
  const auth = await requireStoreAdmin(request, slug, true);
  if (guardFailed(auth)) return auth;
  const orderId = Number(id);
  const body = (await request.json()) as { status?: string; paid?: boolean };
  if (body.status !== undefined && !STATUSES.includes(body.status as OrderStatus)) {
    return Response.json({ error: "Status inválido." }, { status: 400 });
  }
  const rows = await sql<{ id: number }>(
    `update orders set status = coalesce($3, status), paid = coalesce($4, paid), updated_at = now()
     where id = $1 and store_id = $2 returning id`,
    [orderId, auth.storeId, body.status ?? null, typeof body.paid === "boolean" ? body.paid : null],
  );
  if (!rows[0]) return Response.json({ error: "Pedido não encontrado." }, { status: 404 });
  return Response.json({ ok: true });
}

import { requireAdmin } from "@/lib/admin-guard";
import { sql } from "@/lib/db";
import type { OrderStatus } from "@/lib/types";

const STATUSES: OrderStatus[] = ["recebido", "em_preparo", "saiu_para_entrega", "entregue", "cancelado"];

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const { id } = await context.params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return Response.json({ error: "Pedido inválido." }, { status: 400 });
  }
  const body = (await request.json()) as { status?: string; paid?: boolean };
  if (body.status !== undefined && !STATUSES.includes(body.status as OrderStatus)) {
    return Response.json({ error: "Status inválido." }, { status: 400 });
  }
  if (body.status === undefined && typeof body.paid !== "boolean") {
    return Response.json({ error: "Nada para atualizar." }, { status: 400 });
  }
  const rows = await sql<{ id: number }>(
    `update orders set
       status = coalesce($2, status),
       paid = coalesce($3, paid),
       updated_at = now()
     where id = $1
     returning id`,
    [orderId, body.status ?? null, typeof body.paid === "boolean" ? body.paid : null],
  );
  if (!rows[0]) return Response.json({ error: "Pedido não encontrado." }, { status: 404 });
  return Response.json({ ok: true });
}

import { guardFailed, requireStoreAdmin } from "@/lib/admin-guard";
import { sql } from "@/lib/db";
import { listAdminOrders } from "@/lib/orders";

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const auth = await requireStoreAdmin(request, slug);
  if (guardFailed(auth)) return auth;
  const orders = await listAdminOrders(auth.storeId);
  const summary = await sql<{ orders: string; revenue: string }>(
    `select count(*)::text as orders,
            coalesce(sum(total_cents), 0)::text as revenue
     from orders
     where store_id = $1 and status <> 'cancelado'
       and (created_at at time zone 'America/Bahia')::date = (now() at time zone 'America/Bahia')::date`,
    [auth.storeId],
  );
  return Response.json(
    { orders, today: { orders: Number(summary[0]?.orders ?? 0), revenueCents: Number(summary[0]?.revenue ?? 0) } },
    { headers: { "cache-control": "private, no-store" } },
  );
}

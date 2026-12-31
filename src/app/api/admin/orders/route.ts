import { requireAdmin } from "@/lib/admin-guard";
import { listAdminOrders } from "@/lib/orders";
import { sql } from "@/lib/db";

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const orders = await listAdminOrders();
  const summary = await sql<{ orders: string; revenue: string }>(
    `select count(*)::text as orders,
            coalesce(sum(total_cents), 0)::text as revenue
     from orders
     where status <> 'cancelado'
       and (created_at at time zone 'America/Bahia')::date = (now() at time zone 'America/Bahia')::date`,
  );
  return Response.json(
    {
      orders,
      today: {
        orders: Number(summary[0]?.orders ?? 0),
        revenueCents: Number(summary[0]?.revenue ?? 0),
      },
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}

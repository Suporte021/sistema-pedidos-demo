import { guardFailed, requireStoreAdmin } from "@/lib/admin-guard";
import { sql } from "@/lib/db";
import { safePhoto } from "@/lib/photos";
import { getMenu } from "@/lib/store";

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const auth = await requireStoreAdmin(request, slug);
  if (guardFailed(auth)) return auth;
  const categories = await sql<{ id: number; name: string; sort_order: number; active: boolean }>(
    "select id, name, sort_order, active from categories where store_id = $1 order by sort_order, id",
    [auth.storeId],
  );
  return Response.json({ categories, menu: await getMenu(auth.storeId, true) }, { headers: { "cache-control": "private, no-store" } });
}

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const auth = await requireStoreAdmin(request, slug, true);
  if (guardFailed(auth)) return auth;
  const body = (await request.json()) as { kind?: string; name?: string; categoryId?: number; description?: string; priceCents?: number; photoUrl?: string };
  const name = String(body.name ?? "").trim().slice(0, 80);
  if (name.length < 2) return Response.json({ error: "Informe um nome." }, { status: 400 });
  if (body.kind === "category") {
    const rows = await sql<{ id: number }>(
      "insert into categories (store_id, name, sort_order) values ($1, $2, (select coalesce(max(sort_order), 0) + 1 from categories where store_id = $1)) returning id",
      [auth.storeId, name],
    );
    return Response.json({ id: rows[0].id }, { status: 201 });
  }
  const categoryId = Number(body.categoryId);
  const priceCents = Number(body.priceCents);
  const owned = await sql<{ id: number }>("select id from categories where id = $1 and store_id = $2", [categoryId, auth.storeId]);
  if (!owned[0]) return Response.json({ error: "Escolha a categoria." }, { status: 400 });
  if (!Number.isInteger(priceCents) || priceCents < 0) return Response.json({ error: "Informe um preço válido." }, { status: 400 });
  const rows = await sql<{ id: number }>(
    `insert into items (store_id, category_id, name, description, price_cents, photo_url, sort_order)
     values ($1,$2,$3,$4,$5,$6, (select coalesce(max(sort_order), 0) + 1 from items where category_id = $2))
     returning id`,
    [auth.storeId, categoryId, name, String(body.description ?? "").trim().slice(0, 280), priceCents, safePhoto(String(body.photoUrl ?? ""))],
  );
  return Response.json({ id: rows[0].id }, { status: 201 });
}

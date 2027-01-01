import { guardFailed, requireStoreAdmin } from "@/lib/admin-guard";
import { sql } from "@/lib/db";
import { safePhoto } from "@/lib/photos";

export async function PATCH(request: Request, context: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await context.params;
  const auth = await requireStoreAdmin(request, slug, true);
  if (guardFailed(auth)) return auth;
  const itemId = Number(id);
  const body = (await request.json()) as Record<string, unknown>;
  if (body.kind === "category") {
    await sql(
      "update categories set name = coalesce($3, name), active = coalesce($4, active) where id = $1 and store_id = $2",
      [itemId, auth.storeId, body.name ? String(body.name).trim().slice(0, 80) : null, typeof body.active === "boolean" ? body.active : null],
    );
    return Response.json({ ok: true });
  }
  await sql(
    `update items set
       name = coalesce($3, name),
       description = coalesce($4, description),
       price_cents = coalesce($5, price_cents),
       photo_url = coalesce($6, photo_url),
       available = coalesce($7, available),
       category_id = coalesce($8, category_id)
     where id = $1 and store_id = $2`,
    [
      itemId,
      auth.storeId,
      body.name !== undefined ? String(body.name).trim().slice(0, 80) : null,
      body.description !== undefined ? String(body.description).trim().slice(0, 280) : null,
      body.priceCents !== undefined ? Number(body.priceCents) : null,
      body.photoUrl !== undefined ? safePhoto(String(body.photoUrl)) : null,
      typeof body.available === "boolean" ? body.available : null,
      body.categoryId !== undefined ? Number(body.categoryId) : null,
    ],
  );
  if (typeof body.addons === "string") await replaceAddons(itemId, auth.storeId, body.addons);
  return Response.json({ ok: true });
}

export async function DELETE(request: Request, context: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await context.params;
  const auth = await requireStoreAdmin(request, slug, true);
  if (guardFailed(auth)) return auth;
  const itemId = Number(id);
  const url = new URL(request.url);
  if (url.searchParams.get("kind") === "category") {
    const used = await sql<{ count: string }>("select count(*)::text as count from items where category_id = $1 and store_id = $2", [itemId, auth.storeId]);
    if (Number(used[0]?.count ?? 0) > 0) return Response.json({ error: "Tire os itens desta categoria antes de apagá-la." }, { status: 400 });
    await sql("delete from categories where id = $1 and store_id = $2", [itemId, auth.storeId]);
    return Response.json({ ok: true });
  }
  await sql("delete from items where id = $1 and store_id = $2", [itemId, auth.storeId]);
  return Response.json({ ok: true });
}

async function replaceAddons(itemId: number, storeId: number, text: string) {
  const owned = await sql<{ id: number }>("select id from items where id = $1 and store_id = $2", [itemId, storeId]);
  if (!owned[0]) return;
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 12);
  await sql("delete from option_groups where item_id = $1 and name = 'Adicionais'", [itemId]);
  if (lines.length === 0) return;
  const groups = await sql<{ id: number }>(
    `insert into option_groups (item_id, name, required, min_select, max_select, sort_order)
     values ($1, 'Adicionais', false, 0, $2, 9) returning id`,
    [itemId, lines.length],
  );
  let order = 1;
  for (const line of lines) {
    const [rawName, rawPrice] = line.split("|");
    const name = (rawName ?? "").trim().slice(0, 60);
    if (!name) continue;
    const price = Number(String(rawPrice ?? "0").trim().replace(",", "."));
    const cents = Number.isFinite(price) ? Math.max(0, Math.round(price * 100)) : 0;
    await sql("insert into options (group_id, name, price_cents, sort_order) values ($1,$2,$3,$4)", [groups[0].id, name, cents, order]);
    order += 1;
  }
}

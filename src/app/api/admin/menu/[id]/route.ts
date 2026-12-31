import { requireAdmin } from "@/lib/admin-guard";
import { sql } from "@/lib/db";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const { id } = await context.params;
  const itemId = Number(id);
  if (!Number.isInteger(itemId) || itemId <= 0) {
    return Response.json({ error: "Item inválido." }, { status: 400 });
  }
  const body = (await request.json()) as {
    kind?: string;
    name?: string;
    description?: string;
    priceCents?: number;
    photoUrl?: string;
    available?: boolean;
    active?: boolean;
    categoryId?: number;
    addons?: string;
  };

  if (body.kind === "category") {
    const name = body.name !== undefined ? String(body.name).trim().slice(0, 80) : null;
    if (name !== null && name.length < 2) return Response.json({ error: "Informe um nome." }, { status: 400 });
    await sql(
      `update categories set
         name = coalesce($2, name),
         active = coalesce($3, active)
       where id = $1`,
      [itemId, name, typeof body.active === "boolean" ? body.active : null],
    );
    return Response.json({ ok: true });
  }

  const name = body.name !== undefined ? String(body.name).trim().slice(0, 80) : null;
  if (name !== null && name.length < 2) return Response.json({ error: "Informe um nome." }, { status: 400 });
  const price = body.priceCents !== undefined ? Number(body.priceCents) : null;
  if (price !== null && (!Number.isInteger(price) || price < 0 || price > 1000000)) {
    return Response.json({ error: "Preço inválido." }, { status: 400 });
  }
  const photo = body.photoUrl !== undefined ? safePhoto(String(body.photoUrl)) : null;
  const categoryId = body.categoryId !== undefined ? Number(body.categoryId) : null;
  await sql(
    `update items set
       name = coalesce($2, name),
       description = coalesce($3, description),
       price_cents = coalesce($4, price_cents),
       photo_url = coalesce($5, photo_url),
       available = coalesce($6, available),
       category_id = coalesce($7, category_id)
     where id = $1`,
    [
      itemId,
      name,
      body.description !== undefined ? String(body.description).trim().slice(0, 280) : null,
      price,
      photo,
      typeof body.available === "boolean" ? body.available : null,
      categoryId && Number.isInteger(categoryId) ? categoryId : null,
    ],
  );

  if (typeof body.addons === "string") {
    await replaceAddons(itemId, body.addons);
  }
  return Response.json({ ok: true });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const url = new URL(request.url);
  const { id } = await context.params;
  const itemId = Number(id);
  if (!Number.isInteger(itemId) || itemId <= 0) {
    return Response.json({ error: "Item inválido." }, { status: 400 });
  }
  if (url.searchParams.get("kind") === "category") {
    const used = await sql<{ count: string }>("select count(*)::text as count from items where category_id = $1", [itemId]);
    if (Number(used[0]?.count ?? 0) > 0) {
      return Response.json({ error: "Tire os itens desta categoria antes de apagá-la." }, { status: 400 });
    }
    await sql("delete from categories where id = $1", [itemId]);
    return Response.json({ ok: true });
  }
  await sql("delete from items where id = $1", [itemId]);
  return Response.json({ ok: true });
}

function safePhoto(url: string): string {
  if (url === "") return "";
  if (url.startsWith("/food/") || url.startsWith("/api/media/")) return url.slice(0, 180);
  return "";
}

async function replaceAddons(itemId: number, text: string) {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 12);
  await sql("delete from option_groups where item_id = $1 and name = 'Adicionais'", [itemId]);
  if (lines.length === 0) return;
  const groups = await sql<{ id: number }>(
    `insert into option_groups (item_id, name, required, min_select, max_select, sort_order)
     values ($1, 'Adicionais', false, 0, $2, 9) returning id`,
    [itemId, lines.length],
  );
  const groupId = groups[0].id;
  let order = 1;
  for (const line of lines) {
    const [rawName, rawPrice] = line.split("|");
    const name = (rawName ?? "").trim().slice(0, 60);
    if (!name) continue;
    const price = Number(String(rawPrice ?? "0").trim().replace(",", "."));
    const cents = Number.isFinite(price) ? Math.max(0, Math.round(price * 100)) : 0;
    await sql(
      "insert into options (group_id, name, price_cents, sort_order) values ($1, $2, $3, $4)",
      [groupId, name, cents, order],
    );
    order += 1;
  }
}

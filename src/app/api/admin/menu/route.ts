import { requireAdmin } from "@/lib/admin-guard";
import { getMenu } from "@/lib/store";
import { sql } from "@/lib/db";

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const categories = await sql<{ id: number; name: string; sort_order: number; active: boolean }>(
    "select id, name, sort_order, active from categories order by sort_order, id",
  );
  const menu = await getMenu(true);
  return Response.json({ categories, menu }, { headers: { "cache-control": "private, no-store" } });
}

export async function POST(request: Request) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const body = (await request.json()) as {
    kind?: string;
    name?: string;
    categoryId?: number;
    description?: string;
    priceCents?: number;
    photoUrl?: string;
  };
  const name = String(body.name ?? "").trim().slice(0, 80);
  if (name.length < 2) return Response.json({ error: "Informe um nome." }, { status: 400 });

  if (body.kind === "category") {
    const rows = await sql<{ id: number }>(
      "insert into categories (name, sort_order) values ($1, (select coalesce(max(sort_order), 0) + 1 from categories)) returning id",
      [name],
    );
    return Response.json({ id: rows[0].id }, { status: 201 });
  }

  if (body.kind === "item") {
    const categoryId = Number(body.categoryId);
    const priceCents = Number(body.priceCents);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return Response.json({ error: "Escolha a categoria." }, { status: 400 });
    }
    if (!Number.isInteger(priceCents) || priceCents < 0 || priceCents > 1000000) {
      return Response.json({ error: "Informe um preço válido." }, { status: 400 });
    }
    const photoUrl = safePhoto(String(body.photoUrl ?? ""));
    const rows = await sql<{ id: number }>(
      `insert into items (category_id, name, description, price_cents, photo_url, sort_order)
       values ($1, $2, $3, $4, $5, (select coalesce(max(sort_order), 0) + 1 from items where category_id = $1))
       returning id`,
      [categoryId, name, String(body.description ?? "").trim().slice(0, 280), priceCents, photoUrl],
    );
    return Response.json({ id: rows[0].id }, { status: 201 });
  }

  return Response.json({ error: "Ação inválida." }, { status: 400 });
}

function safePhoto(url: string): string {
  if (url.startsWith("/food/") || url.startsWith("/api/media/")) return url.slice(0, 180);
  return "";
}

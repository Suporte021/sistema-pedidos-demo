import { guardFailed, requireStoreAdmin } from "@/lib/admin-guard";
import { listProfessionals, listRooms, listServices } from "@/lib/bookings";
import { sql } from "@/lib/db";
import { safePhoto } from "@/lib/photos";
import { getStoreById } from "@/lib/store";

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const auth = await requireStoreAdmin(request, slug);
  if (guardFailed(auth)) return auth;
  const store = await getStoreById(auth.storeId);
  if (!store) return Response.json({ error: "Loja não encontrada." }, { status: 404 });
  if (store.kind === "reservations") {
    return Response.json({ rooms: await listRooms(store.id, true) }, { headers: { "cache-control": "private, no-store" } });
  }
  return Response.json(
    { services: await listServices(store.id, true), professionals: await listProfessionals(store.id, true) },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const auth = await requireStoreAdmin(request, slug, true);
  if (guardFailed(auth)) return auth;
  const store = await getStoreById(auth.storeId);
  if (!store) return Response.json({ error: "Loja não encontrada." }, { status: 404 });
  const body = (await request.json()) as Record<string, unknown>;
  const name = String(body.name ?? "").trim().slice(0, 80);
  if (name.length < 2) return Response.json({ error: "Informe um nome." }, { status: 400 });
  if (store.kind === "reservations") {
    await sql(
      `insert into rooms (store_id, name, description, price_cents, capacity, quantity, photo_url)
       values ($1,$2,$3,$4,$5,$6,$7)`,
      [store.id, name, String(body.description ?? "").slice(0, 280), Number(body.priceCents) || 0, Number(body.capacity) || 2, Number(body.quantity) || 1, safePhoto(String(body.photoUrl ?? ""))],
    );
    return Response.json({ ok: true }, { status: 201 });
  }
  if (body.kind === "professional") {
    await sql("insert into professionals (store_id, name) values ($1,$2)", [store.id, name]);
    return Response.json({ ok: true }, { status: 201 });
  }
  await sql(
    `insert into services (store_id, name, description, duration_minutes, price_cents, photo_url)
     values ($1,$2,$3,$4,$5,$6)`,
    [store.id, name, String(body.description ?? "").slice(0, 280), Number(body.durationMinutes) || 30, Number(body.priceCents) || 0, safePhoto(String(body.photoUrl ?? ""))],
  );
  return Response.json({ ok: true }, { status: 201 });
}

export async function PATCH(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const auth = await requireStoreAdmin(request, slug, true);
  if (guardFailed(auth)) return auth;
  const body = (await request.json()) as Record<string, unknown>;
  const id = Number(body.id);
  if (body.kind === "room") {
    await sql(
      `update rooms set name = $3, description = $4, price_cents = $5, capacity = $6, quantity = $7, available = $8
       where id = $1 and store_id = $2`,
      [id, auth.storeId, String(body.name ?? "").slice(0, 80), String(body.description ?? "").slice(0, 280), Number(body.priceCents) || 0, Number(body.capacity) || 2, Number(body.quantity) || 1, Boolean(body.available)],
    );
  } else if (body.kind === "professional") {
    await sql("update professionals set name = $3, active = $4 where id = $1 and store_id = $2", [id, auth.storeId, String(body.name ?? "").slice(0, 80), Boolean(body.active)]);
  } else {
    await sql(
      `update services set name = $3, description = $4, duration_minutes = $5, price_cents = $6, available = $7
       where id = $1 and store_id = $2`,
      [id, auth.storeId, String(body.name ?? "").slice(0, 80), String(body.description ?? "").slice(0, 280), Number(body.durationMinutes) || 30, Number(body.priceCents) || 0, Boolean(body.available)],
    );
  }
  return Response.json({ ok: true });
}

import { guardFailed, requireStoreAdmin } from "@/lib/admin-guard";
import { sql } from "@/lib/db";
import { safeColor, safePhoto } from "@/lib/photos";
import { getStoreById } from "@/lib/store";
import type { Hours } from "@/lib/types";

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const auth = await requireStoreAdmin(request, slug);
  if (guardFailed(auth)) return auth;
  return Response.json(await getStoreById(auth.storeId), { headers: { "cache-control": "private, no-store" } });
}

export async function PUT(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const auth = await requireStoreAdmin(request, slug, true);
  if (guardFailed(auth)) return auth;
  const body = (await request.json()) as Record<string, unknown>;
  const name = String(body.name ?? "").trim().slice(0, 80);
  if (name.length < 2) return Response.json({ error: "Informe o nome da loja." }, { status: 400 });
  const delivery = Number(body.deliveryFeeCents ?? 0);
  const minimum = Number(body.minOrderCents ?? 0);
  if (!Number.isInteger(delivery) || delivery < 0 || !Number.isInteger(minimum) || minimum < 0) {
    return Response.json({ error: "Taxa ou pedido mínimo inválido." }, { status: 400 });
  }
  await sql(
    `update stores set
       name = $2, tagline = $3, logo_url = $4, cover_url = $5, primary_color = $6, accent_color = $7,
       whatsapp = $8, phone = $9, address = $10, city = $11, instagram = $12,
       delivery_fee_cents = $13, min_order_cents = $14, is_open = $15, hours = $16::jsonb,
       hours_note = $17, pix_key = $18, slot_minutes = $19, updated_at = now()
     where id = $1`,
    [
      auth.storeId,
      name,
      String(body.tagline ?? "").trim().slice(0, 140),
      safePhoto(String(body.logoUrl ?? "")),
      safePhoto(String(body.coverUrl ?? "")),
      safeColor(String(body.primaryColor ?? "#9a3412")),
      safeColor(String(body.accentColor ?? "#3f6212"), "#3f6212"),
      String(body.whatsapp ?? "").replace(/\D/g, "").slice(0, 15),
      String(body.phone ?? "").replace(/\D/g, "").slice(0, 15),
      String(body.address ?? "").trim().slice(0, 140),
      String(body.city ?? "").trim().slice(0, 80),
      String(body.instagram ?? "").trim().slice(0, 60),
      delivery,
      minimum,
      Boolean(body.isOpen),
      JSON.stringify(sanitizeHours(body.hours)),
      String(body.hoursNote ?? "").trim().slice(0, 180),
      String(body.pixKey ?? "").trim().slice(0, 80),
      Math.min(120, Math.max(10, Number(body.slotMinutes) || 30)),
    ],
  );
  return Response.json({ ok: true });
}

function sanitizeHours(value: unknown): Hours {
  const hours: Hours = {};
  const source = value && typeof value === "object" ? (value as Record<string, { closed?: boolean; open?: string; close?: string; open2?: string; close2?: string }>) : {};
  for (const day of ["0", "1", "2", "3", "4", "5", "6"]) {
    const entry = source[day] ?? {};
    hours[day] = {
      closed: Boolean(entry.closed),
      open: /^\d{2}:\d{2}$/.test(entry.open ?? "") ? entry.open : "11:00",
      close: /^\d{2}:\d{2}$/.test(entry.close ?? "") ? entry.close : "22:00",
      open2: /^\d{2}:\d{2}$/.test(entry.open2 ?? "") ? entry.open2 : undefined,
      close2: /^\d{2}:\d{2}$/.test(entry.close2 ?? "") ? entry.close2 : undefined,
    };
  }
  return hours;
}

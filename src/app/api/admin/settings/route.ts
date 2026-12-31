import { requireAdmin } from "@/lib/admin-guard";
import { sql } from "@/lib/db";
import { getSettings } from "@/lib/store";
import type { Hours } from "@/lib/types";

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  return Response.json(await getSettings(), { headers: { "cache-control": "private, no-store" } });
}

export async function PUT(request: Request) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const body = (await request.json()) as Record<string, unknown>;
  const name = String(body.name ?? "").trim().slice(0, 80);
  if (name.length < 2) return Response.json({ error: "Informe o nome da loja." }, { status: 400 });
  const whatsapp = String(body.whatsapp ?? "").replace(/\D/g, "").slice(0, 15);
  if (whatsapp.length < 10) return Response.json({ error: "Informe o WhatsApp da loja, com DDD." }, { status: 400 });
  const delivery = Number(body.deliveryFeeCents);
  const minimum = Number(body.minOrderCents);
  if (!Number.isInteger(delivery) || delivery < 0 || !Number.isInteger(minimum) || minimum < 0) {
    return Response.json({ error: "Taxa ou pedido mínimo inválido." }, { status: 400 });
  }
  const hours = sanitizeHours(body.hours);
  await sql(
    `update store_settings set
       name = $1,
       tagline = $2,
       logo_url = $3,
       cover_url = $4,
       primary_color = $5,
       accent_color = $6,
       whatsapp = $7,
       phone = $8,
       address = $9,
       city = $10,
       delivery_fee_cents = $11,
       min_order_cents = $12,
       is_open = $13,
       hours = $14::jsonb,
       pix_key = $15,
       updated_at = now()
     where id = 1`,
    [
      name,
      String(body.tagline ?? "").trim().slice(0, 140),
      safePhoto(String(body.logoUrl ?? "")),
      safePhoto(String(body.coverUrl ?? "")),
      safeColor(String(body.primaryColor ?? "#9a3412")),
      safeColor(String(body.accentColor ?? "#3f6212")),
      whatsapp,
      String(body.phone ?? "").replace(/\D/g, "").slice(0, 15),
      String(body.address ?? "").trim().slice(0, 140),
      String(body.city ?? "").trim().slice(0, 80),
      delivery,
      minimum,
      Boolean(body.isOpen),
      JSON.stringify(hours),
      String(body.pixKey ?? "").trim().slice(0, 80),
    ],
  );
  return Response.json({ ok: true });
}

function safePhoto(url: string): string {
  if (url.startsWith("/food/") || url.startsWith("/api/media/")) return url.slice(0, 180);
  return "";
}

function safeColor(value: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#9a3412";
}

function sanitizeHours(value: unknown): Hours {
  const hours: Hours = {};
  const source = value && typeof value === "object" ? (value as Record<string, { closed?: boolean; open?: string; close?: string }>) : {};
  for (const day of ["0", "1", "2", "3", "4", "5", "6"]) {
    const entry = source[day] ?? {};
    const open = /^\d{2}:\d{2}$/.test(entry.open ?? "") ? entry.open : "11:00";
    const close = /^\d{2}:\d{2}$/.test(entry.close ?? "") ? entry.close : "22:00";
    hours[day] = { closed: Boolean(entry.closed), open, close };
  }
  return hours;
}

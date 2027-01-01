import { requireSuperAdmin } from "@/lib/admin-guard";
import { sql } from "@/lib/db";
import { hashPassword, randomPassword } from "@/lib/passwords";
import { defaultHours } from "@/lib/hours";

export async function GET(request: Request) {
  const denied = await requireSuperAdmin(request);
  if (denied) return denied;
  const stores = await sql(
    `select id, slug, kind, name, city, active, admin_user, whatsapp, phone
     from stores order by name`,
  );
  return Response.json({ stores }, { headers: { "cache-control": "private, no-store" } });
}

export async function POST(request: Request) {
  const denied = await requireSuperAdmin(request, true);
  if (denied) return denied;
  const body = (await request.json()) as { slug?: string; name?: string; kind?: string; adminUser?: string };
  const slug = String(body.slug ?? "").trim().toLowerCase();
  const name = String(body.name ?? "").trim().slice(0, 80);
  const kind = body.kind === "reservations" || body.kind === "appointments" ? body.kind : "delivery";
  if (!/^[a-z0-9-]{2,60}$/.test(slug) || name.length < 2) {
    return Response.json({ error: "Informe nome e um endereço curto, só com letras minúsculas e hífen." }, { status: 400 });
  }
  const password = randomPassword();
  try {
    await sql(
      `insert into stores (slug, kind, name, hours, admin_user, admin_password_hash)
       values ($1,$2,$3,$4::jsonb,$5,$6)`,
      [slug, kind, name, JSON.stringify(defaultHours()), String(body.adminUser ?? "dono").slice(0, 40) || "dono", hashPassword(password)],
    );
  } catch {
    return Response.json({ error: "Já existe uma loja com esse endereço." }, { status: 400 });
  }
  return Response.json({ ok: true, slug, password }, { status: 201 });
}

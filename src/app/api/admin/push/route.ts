import { requireAdmin } from "@/lib/admin-guard";
import { sql } from "@/lib/db";
import { getVapidPublicKey } from "@/lib/push";

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  return Response.json({ publicKey: await getVapidPublicKey() }, { headers: { "cache-control": "private, no-store" } });
}

export async function POST(request: Request) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const body = (await request.json()) as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
  const endpoint = String(body.endpoint ?? "");
  const p256dh = String(body.keys?.p256dh ?? "");
  const auth = String(body.keys?.auth ?? "");
  if (!endpoint.startsWith("https://") || !p256dh || !auth) {
    return Response.json({ error: "Inscrição inválida." }, { status: 400 });
  }
  await sql(
    `insert into push_subscriptions (endpoint, p256dh, auth)
     values ($1, $2, $3)
     on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth`,
    [endpoint.slice(0, 500), p256dh.slice(0, 200), auth.slice(0, 200)],
  );
  return Response.json({ ok: true });
}

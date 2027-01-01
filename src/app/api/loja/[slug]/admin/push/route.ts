import { guardFailed, requireStoreAdmin } from "@/lib/admin-guard";
import { sql } from "@/lib/db";
import { getVapidPublicKey } from "@/lib/push";

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const auth = await requireStoreAdmin(request, slug);
  if (guardFailed(auth)) return auth;
  return Response.json({ publicKey: await getVapidPublicKey() }, { headers: { "cache-control": "private, no-store" } });
}

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const auth = await requireStoreAdmin(request, slug, true);
  if (guardFailed(auth)) return auth;
  const body = (await request.json()) as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
  const endpoint = String(body.endpoint ?? "");
  const p256dh = String(body.keys?.p256dh ?? "");
  const keyAuth = String(body.keys?.auth ?? "");
  if (!endpoint.startsWith("https://") || !p256dh || !keyAuth) {
    return Response.json({ error: "Inscrição inválida." }, { status: 400 });
  }
  await sql(
    `insert into push_subscriptions (store_id, endpoint, p256dh, auth)
     values ($1, $2, $3, $4)
     on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, store_id = excluded.store_id`,
    [auth.storeId, endpoint.slice(0, 500), p256dh.slice(0, 200), keyAuth.slice(0, 200)],
  );
  return Response.json({ ok: true });
}

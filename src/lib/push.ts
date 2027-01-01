import * as webpush from "web-push";
import { sql } from "./db";

type Vapid = { publicKey: string; privateKey: string };

async function vapidKeys(): Promise<Vapid | null> {
  const envPublic = process.env.VAPID_PUBLIC_KEY?.trim() ?? "";
  const envPrivate = process.env.VAPID_PRIVATE_KEY?.trim() ?? "";
  if (envPublic && envPrivate) return { publicKey: envPublic, privateKey: envPrivate };

  const rows = await sql<{ key: string; value: string }>(
    "select key, value from app_kv where key in ('vapid_public', 'vapid_private')",
  );
  const found = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  if (found.vapid_public && found.vapid_private) {
    return { publicKey: found.vapid_public, privateKey: found.vapid_private };
  }
  if (process.env.NODE_ENV === "production" && (process.env.RENDER?.trim() || process.env.CURSOR_APP_ID?.trim())) {
    return null;
  }
  const generated = webpush.generateVAPIDKeys();
  await sql(
    `insert into app_kv (key, value) values ('vapid_public', $1), ('vapid_private', $2)
     on conflict (key) do nothing`,
    [generated.publicKey, generated.privateKey],
  );
  const again = await sql<{ key: string; value: string }>(
    "select key, value from app_kv where key in ('vapid_public', 'vapid_private')",
  );
  const stored = Object.fromEntries(again.map((row) => [row.key, row.value]));
  return {
    publicKey: stored.vapid_public ?? generated.publicKey,
    privateKey: stored.vapid_private ?? generated.privateKey,
  };
}

export async function getVapidPublicKey(): Promise<string | null> {
  return (await vapidKeys())?.publicKey ?? null;
}

export async function notifyStore(storeId: number, title: string, body: string, url: string): Promise<void> {
  const keys = await vapidKeys();
  if (!keys) return;
  const subject = process.env.VAPID_SUBJECT?.trim() || "mailto:pedidos@plataforma.local";
  webpush.setVapidDetails(subject, keys.publicKey, keys.privateKey);
  const subs = await sql<{ endpoint: string; p256dh: string; auth: string }>(
    "select endpoint, p256dh, auth from push_subscriptions where store_id = $1",
    [storeId],
  );
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({ title, body, url }),
        );
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await sql("delete from push_subscriptions where endpoint = $1", [sub.endpoint]);
        }
      }
    }),
  );
}

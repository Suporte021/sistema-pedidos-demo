import webpush from "web-push";
import { sql } from "./db";

type Vapid = { publicKey: string; privateKey: string };

async function vapidKeys(): Promise<Vapid> {
  const rows = await sql<{ key: string; value: string }>(
    "select key, value from app_kv where key in ('vapid_public', 'vapid_private')",
  );
  const found = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  if (found.vapid_public && found.vapid_private) {
    return { publicKey: found.vapid_public, privateKey: found.vapid_private };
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

export async function getVapidPublicKey(): Promise<string> {
  return (await vapidKeys()).publicKey;
}

export async function notifyNewOrder(title: string, body: string): Promise<void> {
  const keys = await vapidKeys();
  webpush.setVapidDetails("mailto:pedidos@sabordachapada.local", keys.publicKey, keys.privateKey);
  const subs = await sql<{ endpoint: string; p256dh: string; auth: string }>(
    "select endpoint, p256dh, auth from push_subscriptions",
  );
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({ title, body, url: "/admin" }),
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

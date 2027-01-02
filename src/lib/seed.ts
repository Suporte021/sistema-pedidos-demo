import { sqlNoSeed as sql } from "./db";
import { hashPassword } from "./passwords";
import { DEMO_STORES } from "./seed-data";

function published(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") !== "" || (process.env.RENDER?.trim() ?? "") !== "";
}

function localPasswords(): boolean {
  return process.env.NODE_ENV !== "production" && !published();
}

function seedPassword(): string {
  const fromEnv = process.env.STORE_SEED_PASSWORD?.trim() ?? "";
  if (fromEnv) return fromEnv;
  if (localPasswords()) return "loja-local";
  return "";
}

export async function seedPlatform(): Promise<void> {
  await seedSaborAdmin();
  await repairLocalSaborPassword();
  await fillMissingHashes();
  for (const store of DEMO_STORES) {
    const existing = await sql<{ id: number }>("select id from stores where slug = $1", [store.slug]);
    if (existing[0]) {
      await seedMissingCatalog(existing[0].id, store);
      continue;
    }
    const password = seedPassword();
    const inserted = await sql<{ id: number }>(
      `insert into stores (
        slug, kind, name, tagline, logo_url, cover_url, primary_color, accent_color,
        whatsapp, phone, address, city, instagram, delivery_fee_cents, min_order_cents,
        is_open, hours, hours_note, pix_key, admin_user, admin_password_hash, slot_minutes
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,true,$16::jsonb,$17,'',$18,$19,30)
      returning id`,
      [
        store.slug,
        store.kind,
        store.name,
        store.tagline,
        `https://raw.githubusercontent.com/Suporte021/${store.repo}/main/img/local.webp`,
        `https://raw.githubusercontent.com/Suporte021/${store.repo}/main/img/hero.webp`,
        store.primary,
        store.accent,
        store.whatsapp,
        store.phone,
        store.address,
        store.city,
        store.instagram,
        store.deliveryFeeCents,
        store.minOrderCents,
        JSON.stringify(store.hours),
        store.hoursNote,
        "dono",
        password ? hashPassword(password) : "",
      ],
    );
    await seedMissingCatalog(inserted[0].id, store);
  }
}

async function seedMissingCatalog(storeId: number, store: (typeof DEMO_STORES)[number]): Promise<void> {
  if (store.catalog) {
    const categories = await sql<{ count: string }>(
      "select count(*)::text as count from categories where store_id = $1",
      [storeId],
    );
    if (Number(categories[0]?.count ?? 0) === 0) await seedCatalog(storeId, store.catalog);
  }
  if (store.rooms) {
    const rooms = await sql<{ count: string }>("select count(*)::text as count from rooms where store_id = $1", [storeId]);
    if (Number(rooms[0]?.count ?? 0) === 0) {
      let order = 1;
      for (const room of store.rooms) {
        await sql(
          `insert into rooms (store_id, name, description, price_cents, capacity, quantity, photo_url, sort_order)
           values ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [storeId, room.name, room.description, room.priceCents, room.capacity, room.quantity, room.photo, order],
        );
        order += 1;
      }
    }
  }
  if (store.services) {
    const services = await sql<{ count: string }>(
      "select count(*)::text as count from services where store_id = $1",
      [storeId],
    );
    if (Number(services[0]?.count ?? 0) === 0) {
      let order = 1;
      for (const service of store.services) {
        await sql(
          `insert into services (store_id, name, description, duration_minutes, price_cents, photo_url, sort_order)
           values ($1,$2,$3,$4,$5,$6,$7)`,
          [storeId, service.name, service.description, service.duration, service.priceCents, service.photo, order],
        );
        order += 1;
      }
    }
  }
  if (store.professionals) {
    const professionals = await sql<{ count: string }>(
      "select count(*)::text as count from professionals where store_id = $1",
      [storeId],
    );
    if (Number(professionals[0]?.count ?? 0) === 0) {
      let order = 1;
      for (const name of store.professionals) {
        await sql(
          "insert into professionals (store_id, name, sort_order) values ($1,$2,$3)",
          [storeId, name, order],
        );
        order += 1;
      }
    }
  }
}

async function seedSaborAdmin(): Promise<void> {
  const rows = await sql<{ id: number; admin_password_hash: string }>(
    "select id, admin_password_hash from stores where slug = $1",
    ["sabor-da-chapada"],
  );
  if (!rows[0] || rows[0].admin_password_hash) return;
  const password = process.env.ADMIN_PASSWORD?.trim() || (localPasswords() ? "sabor-local" : seedPassword());
  if (!password) return;
  await sql("update stores set admin_password_hash = $2, admin_user = 'dono' where id = $1", [
    rows[0].id,
    hashPassword(password),
  ]);
}

async function repairLocalSaborPassword(): Promise<void> {
  if (!localPasswords()) return;
  const rows = await sql<{ id: number }>("select id from stores where slug = $1", ["sabor-da-chapada"]);
  if (!rows[0]) return;
  await sql("update stores set admin_password_hash = $2, admin_user = 'dono' where id = $1", [
    rows[0].id,
    hashPassword("sabor-local"),
  ]);
}

async function fillMissingHashes(): Promise<void> {
  const password = seedPassword();
  if (!password) return;
  const rows = await sql<{ id: number }>(
    "select id from stores where (admin_password_hash = '' or admin_password_hash is null) and slug <> 'sabor-da-chapada'",
  );
  for (const row of rows) {
    await sql("update stores set admin_password_hash = $2 where id = $1", [row.id, hashPassword(password)]);
  }
}

async function seedCatalog(
  storeId: number,
  catalog: { name: string; items: { name: string; description: string; priceCents: number; photo: string; addons?: [string, number][] }[] }[],
) {
  let categoryOrder = 1;
  for (const category of catalog) {
    const created = await sql<{ id: number }>(
      "insert into categories (store_id, name, sort_order, active) values ($1,$2,$3,true) returning id",
      [storeId, category.name, categoryOrder],
    );
    const categoryId = created[0].id;
    let itemOrder = 1;
    for (const item of category.items) {
      const inserted = await sql<{ id: number }>(
        `insert into items (store_id, category_id, name, description, price_cents, photo_url, available, sort_order)
         values ($1,$2,$3,$4,$5,$6,true,$7) returning id`,
        [storeId, categoryId, item.name, item.description, item.priceCents, item.photo, itemOrder],
      );
      if (item.addons?.length) {
        const groups = await sql<{ id: number }>(
          `insert into option_groups (item_id, name, required, min_select, max_select, sort_order)
           values ($1, 'Adicionais', false, 0, $2, 1) returning id`,
          [inserted[0].id, item.addons.length],
        );
        let addonOrder = 1;
        for (const [name, price] of item.addons) {
          await sql(
            "insert into options (group_id, name, price_cents, sort_order) values ($1,$2,$3,$4)",
            [groups[0].id, name, price, addonOrder],
          );
          addonOrder += 1;
        }
      }
      itemOrder += 1;
    }
    categoryOrder += 1;
  }
}

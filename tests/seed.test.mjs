import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

const dir = await mkdtemp(path.join(tmpdir(), "seed-"));
process.env.DATABASE_URL = "";
process.env.SQLITE_PATH = path.join(dir, "seed.sqlite");
process.env.NODE_ENV = "test";
delete process.env.RENDER;
delete process.env.CURSOR_APP_ID;

const { seedPlatform } = await import("../src/lib/seed.ts");
const { sqlNoSeed } = await import("../src/lib/db.ts");

test.after(async () => {
  await rm(dir, { recursive: true, force: true });
});

test("seed creates the demo stores and their catalogs", async () => {
  await seedPlatform();
  const stores = await sqlNoSeed("select slug from stores order by slug");
  assert.equal(stores.some((row) => row.slug === "a-garagem"), true);
  assert.equal(stores.some((row) => row.slug === "allstar-barbearia"), true);
  assert.equal(stores.some((row) => row.slug === "soledade-pousada"), true);
  assert.equal(stores.length >= 22, true);

  const items = await sqlNoSeed(
    `select items.id from items
     join stores on stores.id = items.store_id
     where stores.slug = 'a-garagem'`,
  );
  assert.equal(items.length > 0, true);
  const services = await sqlNoSeed(
    `select services.id from services
     join stores on stores.id = services.store_id
     where stores.slug = 'allstar-barbearia'`,
  );
  assert.equal(services.length > 0, true);
});

test("owner edits survive a second seed", async () => {
  await seedPlatform();
  const store = (await sqlNoSeed("select id from stores where slug = 'a-garagem'"))[0];
  await sqlNoSeed(
    `update stores set whatsapp = $2, phone = $3, address = $4, city = $5, instagram = $6
     where id = $1`,
    [store.id, "5574999000111", "74999000111", "Rua Editada, 10", "Irecê - BA", "lojaeditada"],
  );
  const item = (await sqlNoSeed("select id from items where store_id = $1 order by id", [store.id]))[0];
  await sqlNoSeed("update items set name = $2, price_cents = $3 where id = $1", [item.id, "Prato do dono", 1990]);

  await seedPlatform();

  const saved = (await sqlNoSeed(
    "select whatsapp, phone, address, city, instagram from stores where id = $1",
    [store.id],
  ))[0];
  assert.deepEqual(saved, {
    whatsapp: "5574999000111",
    phone: "74999000111",
    address: "Rua Editada, 10",
    city: "Irecê - BA",
    instagram: "lojaeditada",
  });
  const savedItem = (await sqlNoSeed("select name, price_cents from items where id = $1", [item.id]))[0];
  assert.equal(savedItem.name, "Prato do dono");
  assert.equal(Number(savedItem.price_cents), 1990);
});

test("a missing demo store is inserted again on seed", async () => {
  await seedPlatform();
  await sqlNoSeed("delete from stores where slug = 'pet-love-mo'");
  const gone = await sqlNoSeed("select id from stores where slug = 'pet-love-mo'");
  assert.equal(gone.length, 0);

  await seedPlatform();

  const restored = (await sqlNoSeed(
    "select whatsapp, phone, address, city from stores where slug = 'pet-love-mo'",
  ))[0];
  assert.equal(Boolean(restored), true);
  assert.equal(restored.address.length > 0, true);
  const services = await sqlNoSeed(
    `select services.id from services
     join stores on stores.id = services.store_id
     where stores.slug = 'pet-love-mo'`,
  );
  assert.equal(services.length > 0, true);
});

import { sql } from "./db";
import { hoursLabel, isWithinHours } from "./hours";
import type { Hours, MenuCategory, MenuGroup, MenuItem, StoreKind, StoreSettings } from "./types";

type StoreRow = {
  id: number;
  slug: string;
  kind: StoreKind;
  name: string;
  tagline: string;
  logo_url: string;
  cover_url: string;
  primary_color: string;
  accent_color: string;
  whatsapp: string;
  phone: string;
  address: string;
  city: string;
  instagram: string;
  delivery_fee_cents: number;
  min_order_cents: number;
  is_open: boolean;
  hours: Hours | string;
  hours_note: string;
  pix_key: string;
  slot_minutes: number;
  active: boolean;
};

function parseHours(value: Hours | string): Hours {
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as Hours;
    } catch {
      return {};
    }
  }
  return value ?? {};
}

export function mapSettings(row: StoreRow): StoreSettings {
  const hours = parseHours(row.hours);
  const within = isWithinHours(hours);
  return {
    id: row.id,
    slug: row.slug,
    kind: row.kind,
    name: row.name,
    tagline: row.tagline,
    logoUrl: row.logo_url,
    coverUrl: row.cover_url,
    primaryColor: row.primary_color,
    accentColor: row.accent_color,
    whatsapp: row.whatsapp,
    phone: row.phone,
    address: row.address,
    city: row.city,
    instagram: row.instagram ?? "",
    deliveryFeeCents: Number(row.delivery_fee_cents),
    minOrderCents: Number(row.min_order_cents),
    isOpen: row.is_open,
    hours,
    hoursNote: row.hours_note ?? "",
    pixKey: row.pix_key,
    slotMinutes: Number(row.slot_minutes || 30),
    openNow: row.is_open && within,
    hoursLabel: row.hours_note?.trim() ? row.hours_note : hoursLabel(hours),
  };
}

export async function listStores(): Promise<StoreSettings[]> {
  const rows = await sql<StoreRow>("select * from stores where active = true order by name");
  return rows.map(mapSettings);
}

export async function getStoreBySlug(slug: string): Promise<StoreSettings | null> {
  if (!/^[a-z0-9-]{2,60}$/.test(slug)) return null;
  const rows = await sql<StoreRow>("select * from stores where slug = $1 and active = true", [slug]);
  return rows[0] ? mapSettings(rows[0]) : null;
}

export async function getStoreById(id: number): Promise<StoreSettings | null> {
  const rows = await sql<StoreRow>("select * from stores where id = $1", [id]);
  return rows[0] ? mapSettings(rows[0]) : null;
}

export async function getSettings(slug = "sabor-da-chapada"): Promise<StoreSettings> {
  const store = await getStoreBySlug(slug);
  if (!store) throw new Error("Loja ainda não configurada");
  return store;
}

export async function getMenu(storeId: number, includeUnavailable = false): Promise<MenuCategory[]> {
  const categories = await sql<{ id: number; name: string }>(
    `select id, name from categories
     where store_id = $1 and ($2::boolean or active = true)
     order by sort_order, id`,
    [storeId, includeUnavailable],
  );
  const items = await sql<{
    id: number;
    category_id: number;
    name: string;
    description: string;
    price_cents: number;
    photo_url: string;
    available: boolean;
  }>(
    `select id, category_id, name, description, price_cents, photo_url, available
     from items
     where store_id = $1 and ($2::boolean or available = true)
     order by sort_order, id`,
    [storeId, includeUnavailable],
  );
  const groups = await sql<{
    id: number;
    item_id: number;
    name: string;
    required: boolean;
    min_select: number;
    max_select: number;
  }>(
    `select g.id, g.item_id, g.name, g.required, g.min_select, g.max_select
     from option_groups g
     join items i on i.id = g.item_id
     where i.store_id = $1
     order by g.sort_order, g.id`,
    [storeId],
  );
  const options = await sql<{
    id: number;
    group_id: number;
    name: string;
    price_cents: number;
    available: boolean;
  }>(
    `select o.id, o.group_id, o.name, o.price_cents, o.available
     from options o
     join option_groups g on g.id = o.group_id
     join items i on i.id = g.item_id
     where i.store_id = $1 and ($2::boolean or o.available = true)
     order by o.sort_order, o.id`,
    [storeId, includeUnavailable],
  );

  const optionsByGroup = new Map<number, MenuGroup["options"]>();
  for (const option of options) {
    const list = optionsByGroup.get(option.group_id) ?? [];
    list.push({
      id: option.id,
      name: option.name,
      priceCents: Number(option.price_cents),
      available: option.available,
    });
    optionsByGroup.set(option.group_id, list);
  }

  const groupsByItem = new Map<number, MenuGroup[]>();
  for (const group of groups) {
    const list = groupsByItem.get(group.item_id) ?? [];
    list.push({
      id: group.id,
      name: group.name,
      required: group.required,
      minSelect: group.min_select,
      maxSelect: group.max_select,
      options: optionsByGroup.get(group.id) ?? [],
    });
    groupsByItem.set(group.item_id, list);
  }

  const itemsByCategory = new Map<number, MenuItem[]>();
  for (const item of items) {
    const list = itemsByCategory.get(item.category_id) ?? [];
    list.push({
      id: item.id,
      categoryId: item.category_id,
      name: item.name,
      description: item.description,
      priceCents: Number(item.price_cents),
      photoUrl: item.photo_url,
      available: item.available,
      groups: groupsByItem.get(item.id) ?? [],
    });
    itemsByCategory.set(item.category_id, list);
  }

  return categories
    .map((category) => ({
      id: category.id,
      name: category.name,
      items: itemsByCategory.get(category.id) ?? [],
    }))
    .filter((category) => includeUnavailable || category.items.length > 0);
}

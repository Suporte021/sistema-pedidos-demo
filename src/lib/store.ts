import { sql } from "./db";
import { hoursLabel, isWithinHours } from "./hours";
import type { Hours, MenuCategory, MenuGroup, MenuItem, StoreSettings } from "./types";

type SettingsRow = {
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
  delivery_fee_cents: number;
  min_order_cents: number;
  is_open: boolean;
  hours: Hours | string;
  pix_key: string;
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

export function mapSettings(row: SettingsRow): StoreSettings {
  const hours = parseHours(row.hours);
  const within = isWithinHours(hours);
  return {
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
    deliveryFeeCents: Number(row.delivery_fee_cents),
    minOrderCents: Number(row.min_order_cents),
    isOpen: row.is_open,
    hours,
    pixKey: row.pix_key,
    openNow: row.is_open && within,
    hoursLabel: hoursLabel(hours),
  };
}

export async function getSettings(): Promise<StoreSettings> {
  const rows = await sql<SettingsRow>("select * from store_settings where id = 1");
  if (!rows[0]) throw new Error("Loja ainda não configurada");
  return mapSettings(rows[0]);
}

export async function getMenu(includeUnavailable = false): Promise<MenuCategory[]> {
  const categories = await sql<{ id: number; name: string }>(
    `select id, name from categories
     where ($1::boolean or active = true)
     order by sort_order, id`,
    [includeUnavailable],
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
     where ($1::boolean or available = true)
     order by sort_order, id`,
    [includeUnavailable],
  );
  const groups = await sql<{
    id: number;
    item_id: number;
    name: string;
    required: boolean;
    min_select: number;
    max_select: number;
  }>("select id, item_id, name, required, min_select, max_select from option_groups order by sort_order, id");
  const options = await sql<{
    id: number;
    group_id: number;
    name: string;
    price_cents: number;
    available: boolean;
  }>(
    `select id, group_id, name, price_cents, available from options
     where ($1::boolean or available = true)
     order by sort_order, id`,
    [includeUnavailable],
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

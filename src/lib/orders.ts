import { randomBytes } from "node:crypto";
import { sql, withTransaction } from "./db";
import { formatBRL } from "./money";
import { formatBrazilPhone, normalizeBrazilPhone, whatsappLink } from "./phone";
import { getStoreById } from "./store";
import type { StoreSettings } from "./types";
import type { CartOption, OrderStatus, PublicOrder } from "./types";
import { STATUS_LABEL } from "./types";

export type CheckoutInput = {
  customerName?: string;
  customerPhone?: string;
  fulfillment?: string;
  street?: string;
  number?: string;
  neighborhood?: string;
  complement?: string;
  reference?: string;
  paymentMethod?: string;
  needsChange?: boolean;
  changeFor?: string;
  notes?: string;
  items?: {
    itemId?: number;
    quantity?: number;
    optionIds?: number[];
    observation?: string;
  }[];
};

function clean(value: unknown, max: number): string {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function parseChangeCents(value: string): number | null {
  const normalized = value.trim().replace(/\s/g, "").replace("R$", "").replace(/\./g, "").replace(",", ".");
  if (!normalized) return null;
  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return Math.round(amount * 100);
}

export async function placeOrder(store: StoreSettings, input: CheckoutInput): Promise<{ token: string; number: number }> {
  if (!store.openNow) {
    throw new Error("A loja está fechada agora. Volte no horário de funcionamento.");
  }

  const customerName = clean(input.customerName, 80);
  if (customerName.length < 2) throw new Error("Informe seu nome.");

  const phone = normalizeBrazilPhone(String(input.customerPhone ?? ""));
  if (!phone) throw new Error("Informe um WhatsApp válido, com DDD.");

  const fulfillment = input.fulfillment === "pickup" ? "pickup" : input.fulfillment === "delivery" ? "delivery" : "";
  if (!fulfillment) throw new Error("Escolha entrega ou retirada.");

  const street = clean(input.street, 120);
  const numberAddr = clean(input.number, 20);
  const neighborhood = clean(input.neighborhood, 80);
  const complement = clean(input.complement, 80);
  const reference = clean(input.reference, 120);

  if (fulfillment === "delivery") {
    if (street.length < 3) throw new Error("Informe a rua.");
    if (!numberAddr) throw new Error("Informe o número.");
    if (neighborhood.length < 2) throw new Error("Informe o bairro.");
    if (reference.length < 3) throw new Error("Informe um ponto de referência.");
  }

  const payment = input.paymentMethod;
  if (payment !== "pix" && payment !== "dinheiro" && payment !== "cartao") {
    throw new Error("Escolha a forma de pagamento.");
  }

  let needsChange = false;
  let changeForCents: number | null = null;
  if (payment === "dinheiro") {
    if (typeof input.needsChange !== "boolean") throw new Error("Diga se precisa de troco.");
    needsChange = input.needsChange;
    if (needsChange) {
      changeForCents = parseChangeCents(String(input.changeFor ?? ""));
      if (changeForCents === null) throw new Error("Informe para quanto precisa de troco.");
    }
  }

  const rawItems = Array.isArray(input.items) ? input.items : [];
  if (rawItems.length === 0) throw new Error("Seu carrinho está vazio.");
  if (rawItems.length > 40) throw new Error("Pedido grande demais.");

  const lines: {
    itemId: number;
    name: string;
    quantity: number;
    unitPriceCents: number;
    options: CartOption[];
    observation: string;
    lineTotalCents: number;
  }[] = [];

  for (const raw of rawItems) {
    const itemId = Number(raw.itemId);
    const quantity = Number(raw.quantity);
    if (!Number.isInteger(itemId) || itemId <= 0) throw new Error("Item inválido no carrinho.");
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) throw new Error("Quantidade inválida.");

    const items = await sql<{
      id: number;
      name: string;
      price_cents: number;
      available: boolean;
    }>("select id, name, price_cents, available from items where id = $1 and store_id = $2", [itemId, store.id]);
    const item = items[0];
    if (!item || !item.available) throw new Error("Um item do carrinho não está mais disponível.");

    const groups = await sql<{
      id: number;
      name: string;
      required: boolean;
      min_select: number;
      max_select: number;
    }>("select id, name, required, min_select, max_select from option_groups where item_id = $1", [itemId]);

    const optionIds = Array.isArray(raw.optionIds) ? raw.optionIds.map(Number) : [];
    if (optionIds.some((id) => !Number.isInteger(id) || id <= 0)) throw new Error("Opção inválida.");
    if (new Set(optionIds).size !== optionIds.length) throw new Error("Opção repetida.");

    const selected: CartOption[] = [];
    if (optionIds.length > 0) {
      const rows = await sql<{
        id: number;
        group_id: number;
        name: string;
        price_cents: number;
        available: boolean;
        item_id: number;
      }>(
        `select o.id, o.group_id, o.name, o.price_cents, o.available, g.item_id
         from options o
         join option_groups g on g.id = o.group_id
         where o.id = any($1::int[])`,
        [optionIds],
      );
      if (rows.length !== optionIds.length) throw new Error("Uma opção escolhida não existe mais.");
      for (const row of rows) {
        if (!row.available || row.item_id !== itemId) throw new Error("Uma opção escolhida não está disponível.");
        selected.push({ id: row.id, name: row.name, priceCents: Number(row.price_cents) });
      }
    }

    for (const group of groups) {
      const count = selected.filter((option) => {
        return optionIds.includes(option.id);
      }).length;
      const inGroup = await sql<{ id: number }>("select id from options where group_id = $1", [group.id]);
      const ids = new Set(inGroup.map((row) => row.id));
      const chosen = selected.filter((option) => ids.has(option.id)).length;
      const min = group.required ? Math.max(1, group.min_select) : group.min_select;
      if (chosen < min) throw new Error(`Escolha ${group.name.toLowerCase()} em ${item.name}.`);
      if (chosen > group.max_select) throw new Error(`Há opções demais em ${group.name.toLowerCase()}.`);
      void count;
    }

    const optionsTotal = selected.reduce((sum, option) => sum + option.priceCents, 0);
    const unit = Number(item.price_cents) + optionsTotal;
    lines.push({
      itemId,
      name: item.name,
      quantity,
      unitPriceCents: unit,
      options: selected,
      observation: clean(raw.observation, 180),
      lineTotalCents: unit * quantity,
    });
  }

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  if (subtotal < store.minOrderCents) {
    throw new Error(`O pedido mínimo é ${formatBRL(store.minOrderCents)}.`);
  }
  const deliveryFee = fulfillment === "delivery" ? store.deliveryFeeCents : 0;
  const total = subtotal + deliveryFee;
  if (needsChange && changeForCents !== null && changeForCents < total) {
    throw new Error("O valor do troco precisa ser maior ou igual ao total.");
  }

  const recent = await sql<{ count: string }>(
    `select count(*)::text as count from orders
     where store_id = $1 and customer_phone = $2 and created_at > now() - interval '2 minutes'`,
    [store.id, phone],
  );
  if (Number(recent[0]?.count ?? 0) >= 4) {
    throw new Error("Muitos pedidos seguidos. Espere um instante e tente de novo.");
  }

  const token = randomBytes(16).toString("hex");
  const notes = clean(input.notes, 240);

  const created = await withTransaction(async (client) => {
    const next = await client.query<{ number: number }>(
      "select coalesce(max(number), 1000) + 1 as number from orders where store_id = $1",
      [store.id],
    );
    const orderNumber = Number(next.rows[0]?.number ?? 1001);
    const inserted = await client.query<{ id: number; number: number }>(
      `insert into orders (
        store_id, number, public_token, customer_name, customer_phone, fulfillment,
        street, number_addr, neighborhood, complement, reference,
        payment_method, needs_change, change_for_cents, notes,
        subtotal_cents, delivery_fee_cents, total_cents
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
      returning id, number`,
      [
        store.id,
        orderNumber,
        token,
        customerName,
        phone,
        fulfillment,
        fulfillment === "delivery" ? street : "",
        fulfillment === "delivery" ? numberAddr : "",
        fulfillment === "delivery" ? neighborhood : "",
        fulfillment === "delivery" ? complement : "",
        fulfillment === "delivery" ? reference : "",
        payment,
        needsChange,
        changeForCents,
        notes,
        subtotal,
        deliveryFee,
        total,
      ],
    );
    const order = inserted.rows[0];
    for (const line of lines) {
      await client.query(
        `insert into order_items (
          order_id, item_id, name, quantity, unit_price_cents, options_json, observation, line_total_cents
        ) values ($1,$2,$3,$4,$5,$6::jsonb,$7,$8)`,
        [
          order.id,
          line.itemId,
          line.name,
          line.quantity,
          line.unitPriceCents,
          JSON.stringify(line.options),
          line.observation,
          line.lineTotalCents,
        ],
      );
    }
    return order;
  });

  return { token, number: created.number };
}

type OrderRow = {
  id: number;
  store_id: number;
  number: number;
  public_token: string;
  status: OrderStatus;
  fulfillment: "delivery" | "pickup";
  customer_name: string;
  customer_phone: string;
  street: string;
  number_addr: string;
  neighborhood: string;
  complement: string;
  reference: string;
  payment_method: string;
  needs_change: boolean;
  change_for_cents: number | null;
  notes: string;
  subtotal_cents: number;
  delivery_fee_cents: number;
  total_cents: number;
  paid: boolean;
  created_at: string | Date;
};

type ItemRow = {
  order_id: number;
  name: string;
  quantity: number;
  options_json: CartOption[] | string;
  observation: string;
  line_total_cents: number;
};

function parseOptions(value: CartOption[] | string): CartOption[] {
  if (Array.isArray(value)) return value;
  try {
    return JSON.parse(value) as CartOption[];
  } catch {
    return [];
  }
}

function paymentLabel(method: string, needsChange: boolean, changeFor: number | null): string {
  if (method === "pix") return "Pix";
  if (method === "cartao") return "Cartão na entrega";
  if (needsChange && changeFor) return `Dinheiro, troco para ${formatBRL(changeFor)}`;
  return "Dinheiro, sem troco";
}

export function orderWhatsappText(order: OrderRow, items: ItemRow[], storeName: string): string {
  const lines = [
    `*Pedido #${order.number} — ${storeName}*`,
    `Cliente: ${order.customer_name}`,
    `WhatsApp: ${formatBrazilPhone(order.customer_phone)}`,
    order.fulfillment === "delivery"
      ? `Entrega: ${order.street}, ${order.number_addr} — ${order.neighborhood}`
      : "Retirada no local",
  ];
  if (order.fulfillment === "delivery" && order.complement) lines.push(`Complemento: ${order.complement}`);
  if (order.fulfillment === "delivery" && order.reference) lines.push(`Referência: ${order.reference}`);
  lines.push("");
  for (const item of items) {
    const options = parseOptions(item.options_json)
      .map((option) => option.name)
      .join(", ");
    lines.push(`${item.quantity}x ${item.name}${options ? ` (${options})` : ""} — ${formatBRL(Number(item.line_total_cents))}`);
    if (item.observation) lines.push(`Obs.: ${item.observation}`);
  }
  lines.push("");
  lines.push(`Subtotal: ${formatBRL(Number(order.subtotal_cents))}`);
  lines.push(`Taxa de entrega: ${formatBRL(Number(order.delivery_fee_cents))}`);
  lines.push(`Total: ${formatBRL(Number(order.total_cents))}`);
  lines.push(`Pagamento: ${paymentLabel(order.payment_method, order.needs_change, order.change_for_cents)}`);
  if (order.notes) lines.push(`Observação do pedido: ${order.notes}`);
  lines.push(`Status: ${STATUS_LABEL[order.status]}`);
  return lines.join("\n");
}

export async function getPublicOrder(token: string, slug?: string): Promise<(PublicOrder & { storeSlug: string; storeName: string }) | null> {
  if (!/^[a-f0-9]{32}$/.test(token)) return null;
  const orders = await sql<OrderRow>("select * from orders where public_token = $1", [token]);
  const order = orders[0];
  if (!order) return null;
  const store = await getStoreById(order.store_id);
  if (!store) return null;
  if (slug && store.slug !== slug) return null;
  const items = await sql<ItemRow>(
    "select order_id, name, quantity, options_json, observation, line_total_cents from order_items where order_id = $1 order by id",
    [order.id],
  );
  return {
    number: order.number,
    token: order.public_token,
    status: order.status,
    fulfillment: order.fulfillment,
    customerName: order.customer_name,
    paymentMethod: paymentLabel(order.payment_method, order.needs_change, order.change_for_cents),
    subtotalCents: Number(order.subtotal_cents),
    deliveryFeeCents: Number(order.delivery_fee_cents),
    totalCents: Number(order.total_cents),
    createdAt: new Date(order.created_at).toISOString(),
    items: items.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      options: parseOptions(item.options_json),
      observation: item.observation,
      lineTotalCents: Number(item.line_total_cents),
    })),
    whatsappUrl: store.whatsapp ? whatsappLink(store.whatsapp, orderWhatsappText(order, items, store.name)) : "",
    storeSlug: store.slug,
    storeName: store.name,
  };
}

export type AdminOrder = PublicOrder & {
  id: number;
  customerPhone: string;
  street: string;
  numberAddr: string;
  neighborhood: string;
  complement: string;
  reference: string;
  notes: string;
  needsChange: boolean;
  changeForCents: number | null;
  paid: boolean;
  paymentCode: string;
};

export async function listAdminOrders(storeId: number): Promise<AdminOrder[]> {
  const orders = await sql<OrderRow>("select * from orders where store_id = $1 order by created_at desc limit 200", [storeId]);
  if (orders.length === 0) return [];
  const ids = orders.map((order) => order.id);
  const items = await sql<ItemRow>(
    "select order_id, name, quantity, options_json, observation, line_total_cents from order_items where order_id = any($1::int[]) order by id",
    [ids],
  );
  const store = await getStoreById(storeId);
  if (!store) return [];
  return orders.map((order) => {
    const orderItems = items.filter((item) => item.order_id === order.id);
    return {
      id: order.id,
      number: order.number,
      token: order.public_token,
      status: order.status,
      fulfillment: order.fulfillment,
      customerName: order.customer_name,
      customerPhone: order.customer_phone,
      street: order.street,
      numberAddr: order.number_addr,
      neighborhood: order.neighborhood,
      complement: order.complement,
      reference: order.reference,
      paymentMethod: paymentLabel(order.payment_method, order.needs_change, order.change_for_cents),
      paymentCode: order.payment_method,
      needsChange: order.needs_change,
      changeForCents: order.change_for_cents === null ? null : Number(order.change_for_cents),
      notes: order.notes,
      subtotalCents: Number(order.subtotal_cents),
      deliveryFeeCents: Number(order.delivery_fee_cents),
      totalCents: Number(order.total_cents),
      paid: order.paid,
      createdAt: new Date(order.created_at).toISOString(),
      items: orderItems.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        options: parseOptions(item.options_json),
        observation: item.observation,
        lineTotalCents: Number(item.line_total_cents),
      })),
      whatsappUrl: whatsappLink(order.customer_phone, orderWhatsappText(order, orderItems, store.name)),
    };
  });
}

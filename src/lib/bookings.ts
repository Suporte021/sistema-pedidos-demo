import { randomBytes } from "node:crypto";
import { sql, withTransaction, type SqlClient } from "./db";
import { isWithinHours } from "./hours";
import { slotIsFree, type BusyBlock } from "./overlap";
import { normalizeBrazilPhone, whatsappLink } from "./phone";
import type { AppointmentStatus, Professional, ReservationStatus, RoomType, ServiceItem, StoreSettings } from "./types";

function clean(value: unknown, max: number): string {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function token(): string {
  return randomBytes(16).toString("hex");
}

export async function listRooms(storeId: number, includeUnavailable = false): Promise<RoomType[]> {
  const rows = await sql<{
    id: number; name: string; description: string; price_cents: number; capacity: number; quantity: number; photo_url: string; available: boolean;
  }>(
    `select id, name, description, price_cents, capacity, quantity, photo_url, available
     from rooms where store_id = $1 and ($2::boolean or available = true)
     order by sort_order, id`,
    [storeId, includeUnavailable],
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    priceCents: Number(row.price_cents),
    capacity: Number(row.capacity),
    quantity: Number(row.quantity),
    photoUrl: row.photo_url,
    available: row.available,
  }));
}

export async function listServices(storeId: number, includeUnavailable = false): Promise<ServiceItem[]> {
  const rows = await sql<{
    id: number; name: string; description: string; duration_minutes: number; price_cents: number; photo_url: string; available: boolean;
  }>(
    `select id, name, description, duration_minutes, price_cents, photo_url, available
     from services where store_id = $1 and ($2::boolean or available = true)
     order by sort_order, id`,
    [storeId, includeUnavailable],
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    durationMinutes: Number(row.duration_minutes),
    priceCents: Number(row.price_cents),
    photoUrl: row.photo_url,
    available: row.available,
  }));
}

export async function listProfessionals(storeId: number, includeInactive = false): Promise<Professional[]> {
  const rows = await sql<{ id: number; name: string; active: boolean }>(
    `select id, name, active from professionals
     where store_id = $1 and ($2::boolean or active = true)
     order by sort_order, id`,
    [storeId, includeInactive],
  );
  return rows.map((row) => ({ id: row.id, name: row.name, active: row.active }));
}

function nights(checkIn: string, checkOut: string): number {
  const start = Date.parse(`${checkIn}T12:00:00`);
  const end = Date.parse(`${checkOut}T12:00:00`);
  return Math.round((end - start) / 86400000);
}

export async function createReservation(store: StoreSettings, input: Record<string, unknown>) {
  const customerName = clean(input.customerName, 80);
  if (customerName.length < 2) throw new Error("Informe seu nome.");
  const phone = normalizeBrazilPhone(String(input.customerPhone ?? ""));
  if (!phone) throw new Error("Informe um WhatsApp válido, com DDD.");
  const checkIn = String(input.checkIn ?? "");
  const checkOut = String(input.checkOut ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(checkIn) || !/^\d{4}-\d{2}-\d{2}$/.test(checkOut)) {
    throw new Error("Informe as datas de entrada e saída.");
  }
  if (nights(checkIn, checkOut) < 1) throw new Error("A saída precisa ser depois da entrada.");
  const guests = Number(input.guests);
  if (!Number.isInteger(guests) || guests < 1 || guests > 12) throw new Error("Informe o número de hóspedes.");
  const roomId = Number(input.roomId);
  const rooms = await sql<{ id: number; name: string; capacity: number; quantity: number; available: boolean }>(
    "select id, name, capacity, quantity, available from rooms where id = $1 and store_id = $2",
    [roomId, store.id],
  );
  const room = rooms[0];
  if (!room || !room.available) throw new Error("Escolha um tipo de quarto disponível.");
  if (guests > room.capacity) throw new Error("Esse quarto não comporta essa quantidade de hóspedes.");

  const overlapping = await sql<{ count: string }>(
    `select count(*)::text as count from reservations
     where store_id = $1 and room_id = $2 and status in ('pendente', 'confirmada')
       and check_in < $4 and check_out > $3`,
    [store.id, room.id, checkIn, checkOut],
  );
  if (Number(overlapping[0]?.count ?? 0) >= room.quantity) {
    throw new Error("Não há quarto desse tipo livre nessas datas.");
  }

  const publicToken = token();
  await sql(
    `insert into reservations (
      store_id, public_token, customer_name, customer_phone, room_id, room_name, check_in, check_out, guests, notes
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [store.id, publicToken, customerName, phone, room.id, room.name, checkIn, checkOut, guests, clean(input.notes, 240)],
  );
  return { token: publicToken };
}

export async function getReservation(publicToken: string, slug?: string) {
  if (!/^[a-f0-9]{32}$/.test(publicToken)) return null;
  const rows = await sql<{
    public_token: string; status: ReservationStatus; customer_name: string; customer_phone: string;
    room_name: string; check_in: string; check_out: string; guests: number; notes: string; store_id: number; created_at: string;
  }>("select * from reservations where public_token = $1", [publicToken]);
  const row = rows[0];
  if (!row) return null;
  const stores = await sql<{ slug: string; name: string; whatsapp: string }>(
    "select slug, name, whatsapp from stores where id = $1",
    [row.store_id],
  );
  const store = stores[0];
  if (!store || (slug && store.slug !== slug)) return null;
  const text = `Reserva ${store.name}: ${row.room_name}, ${row.check_in} a ${row.check_out}, ${row.guests} hóspede(s).`;
  return {
    token: row.public_token,
    status: row.status,
    customerName: row.customer_name,
    roomName: row.room_name,
    checkIn: row.check_in,
    checkOut: row.check_out,
    guests: Number(row.guests),
    notes: row.notes,
    storeSlug: store.slug,
    storeName: store.name,
    whatsappUrl: store.whatsapp ? whatsappLink(store.whatsapp, text) : "",
  };
}

function bahiaDate(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bahia" }).format(date);
}

function slotList(store: StoreSettings, date: string, duration: number): string[] {
  const weekday = new Date(`${date}T12:00:00-03:00`).getDay();
  const day = store.hours[String(weekday)];
  if (!day || day.closed || !day.open || !day.close) return [];
  const windows = [[day.open, day.close], day.open2 && day.close2 ? [day.open2, day.close2] : null].filter(Boolean) as [string, string][];
  const slots: string[] = [];
  const step = store.slotMinutes || 30;
  for (const [open, close] of windows) {
    let [h, m] = open.split(":").map(Number);
    const [ch, cm] = close.split(":").map(Number);
    const end = ch * 60 + cm;
    while (h * 60 + m + duration <= end) {
      slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
      m += step;
      h += Math.floor(m / 60);
      m %= 60;
    }
  }
  return slots;
}

export async function availableSlots(store: StoreSettings, date: string, serviceId: number, professionalId?: number | null) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Escolha uma data.");
  const services = await listServices(store.id);
  const service = services.find((item) => item.id === serviceId);
  if (!service) throw new Error("Escolha um serviço.");
  const slots = slotList(store, date, service.durationMinutes);
  const taken = await loadBusy(sql, store.id, date);
  return slots.filter((slot) => slotIsFree(
    { startsAt: `${date}T${slot}`, durationMinutes: service.durationMinutes, professionalId: professionalId ?? null },
    taken,
  ));
}

async function loadBusy(
  query: typeof sql | SqlClient["query"],
  storeId: number,
  date: string,
): Promise<BusyBlock[]> {
  const rows = await query<{ starts_at: string; professional_id: number | null; duration_minutes: number }>(
    `select starts_at, professional_id, duration_minutes from appointments
     where store_id = $1 and starts_at like $2 and status in ('pendente', 'confirmado')`,
    [storeId, `${date}%`],
  );
  const list = Array.isArray(rows) ? rows : rows.rows;
  return list.map((row) => ({
    startsAt: row.starts_at,
    durationMinutes: Number(row.duration_minutes),
    professionalId: row.professional_id == null ? null : Number(row.professional_id),
  }));
}

export async function createAppointment(store: StoreSettings, input: Record<string, unknown>) {
  if (!store.openNow && !isWithinHours(store.hours)) {
    // booking can still be requested for a future slot even if closed now
  }
  const customerName = clean(input.customerName, 80);
  if (customerName.length < 2) throw new Error("Informe seu nome.");
  const phone = normalizeBrazilPhone(String(input.customerPhone ?? ""));
  if (!phone) throw new Error("Informe um WhatsApp válido, com DDD.");
  const date = String(input.date ?? "");
  const time = String(input.time ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) throw new Error("Escolha data e horário.");
  if (date < bahiaDate()) throw new Error("Escolha uma data a partir de hoje.");
  const serviceId = Number(input.serviceId);
  const services = await sql<{ id: number; name: string; duration_minutes: number; available: boolean }>(
    "select id, name, duration_minutes, available from services where id = $1 and store_id = $2",
    [serviceId, store.id],
  );
  const service = services[0];
  if (!service || !service.available) throw new Error("Escolha um serviço disponível.");
  let professionalId: number | null = null;
  let professionalName = "";
  if (input.professionalId) {
    professionalId = Number(input.professionalId);
    const pros = await sql<{ id: number; name: string; active: boolean }>(
      "select id, name, active from professionals where id = $1 and store_id = $2",
      [professionalId, store.id],
    );
    if (!pros[0] || !pros[0].active) throw new Error("Profissional indisponível.");
    professionalName = pros[0].name;
  }
  const startsAt = `${date}T${time}`;
  const allowed = slotList(store, date, service.duration_minutes);
  if (!allowed.includes(time)) throw new Error("Esse horário não está disponível.");
  const publicToken = token();
  await withTransaction(async (client) => {
    await client.query("select id from stores where id = $1 for update", [store.id]);
    const taken = await loadBusy(client.query.bind(client), store.id, date);
    if (!slotIsFree(
      { startsAt, durationMinutes: Number(service.duration_minutes), professionalId },
      taken,
    )) {
      throw new Error("Esse horário acabou de ser ocupado. Escolha outro.");
    }
    await client.query(
      `insert into appointments (
        store_id, public_token, customer_name, customer_phone, service_id, service_name,
        professional_id, professional_name, starts_at, duration_minutes, notes
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [store.id, publicToken, customerName, phone, service.id, service.name, professionalId, professionalName, startsAt, service.duration_minutes, clean(input.notes, 240)],
    );
  });
  return { token: publicToken };
}

export async function getAppointment(publicToken: string, slug?: string) {
  if (!/^[a-f0-9]{32}$/.test(publicToken)) return null;
  const rows = await sql<{
    public_token: string; status: AppointmentStatus; customer_name: string; service_name: string;
    professional_name: string; starts_at: string; notes: string; store_id: number;
  }>("select * from appointments where public_token = $1", [publicToken]);
  const row = rows[0];
  if (!row) return null;
  const stores = await sql<{ slug: string; name: string; whatsapp: string }>(
    "select slug, name, whatsapp from stores where id = $1",
    [row.store_id],
  );
  const store = stores[0];
  if (!store || (slug && store.slug !== slug)) return null;
  const text = `Agendamento ${store.name}: ${row.service_name} em ${row.starts_at.replace("T", " ")}.`;
  return {
    token: row.public_token,
    status: row.status,
    customerName: row.customer_name,
    serviceName: row.service_name,
    professionalName: row.professional_name,
    startsAt: row.starts_at,
    notes: row.notes,
    storeSlug: store.slug,
    storeName: store.name,
    whatsappUrl: store.whatsapp ? whatsappLink(store.whatsapp, text) : "",
  };
}

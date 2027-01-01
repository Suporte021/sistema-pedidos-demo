import assert from "node:assert/strict";
import test from "node:test";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";

function addMinutes(time, minutes) {
  const [hour, minute] = time.split(":").map(Number);
  const total = hour * 60 + minute + minutes;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

async function request(path, { method = "GET", body, cookie } = {}) {
  const headers = { Origin: BASE };
  if (cookie) headers.Cookie = cookie;
  if (body) {
    headers["Content-Type"] = "application/json";
    headers["x-csrf-token"] = cookie?.match(/plataforma_csrf=([^;]+)/)?.[1] ?? "";
    headers["sec-fetch-site"] = "same-origin";
  }
  const response = await fetch(BASE + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let payload = {};
  try { payload = text ? JSON.parse(text) : {}; } catch { payload = { raw: text }; }
  const setCookie = response.headers.getSetCookie?.() ?? [];
  return { status: response.status, payload, setCookie };
}

async function csrfCookie() {
  const response = await fetch(BASE + "/api/csrf");
  const payload = await response.json();
  return `plataforma_csrf=${payload.token}`;
}

test("unknown store pages and catalog return 404", async () => {
  for (const path of ["/loja/nao-existe", "/loja/nao-existe/admin", "/api/loja/nao-existe/catalog"]) {
    const response = await fetch(BASE + path);
    assert.equal(response.status, 404, path);
  }
});

test("appointment overlap uses duration and rejects a raced duplicate", async () => {
  const catalog = await request("/api/loja/allstar-barbearia/catalog");
  assert.equal(catalog.status, 200);
  const cut = catalog.payload.services.find((item) => item.name === "Corte masculino");
  const beard = catalog.payload.services.find((item) => item.name === "Barba");
  const professionalId = catalog.payload.professionals[0].id;
  const date = new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10);

  const openSlots = await request(`/api/loja/allstar-barbearia/appointments?date=${date}&serviceId=${cut.id}&professionalId=${professionalId}`);
  const start = openSlots.payload.slots.find((slot) => slot.endsWith(":00") && openSlots.payload.slots.includes(addMinutes(slot, 30)));
  assert.ok(start, `sem horário livre em ${date}`);
  const overlapTime = addMinutes(start, 30);
  const afterTime = addMinutes(start, 60);

  const cookie = await csrfCookie();
  const first = await request("/api/loja/allstar-barbearia/appointments", {
    method: "POST",
    cookie,
    body: {
      serviceId: cut.id,
      professionalId,
      date,
      time: start,
      customerName: "Cliente Teste",
      customerPhone: "74999990201",
    },
  });
  assert.equal(first.status, 201, JSON.stringify(first.payload));

  const slots = await request(`/api/loja/allstar-barbearia/appointments?date=${date}&serviceId=${beard.id}&professionalId=${professionalId}`);
  assert.equal(slots.payload.slots.includes(overlapTime), false);
  assert.equal(slots.payload.slots.includes(afterTime), true);

  const overlap = await request("/api/loja/allstar-barbearia/appointments", {
    method: "POST",
    cookie: await csrfCookie(),
    body: {
      serviceId: beard.id,
      professionalId,
      date,
      time: overlapTime,
      customerName: "Cliente Sobreposto",
      customerPhone: "74999990202",
    },
  });
  assert.equal(overlap.status, 400);

  const raced = await Promise.all([1, 2].map(async (index) => {
    const raceCookie = await csrfCookie();
    return request("/api/loja/allstar-barbearia/appointments", {
      method: "POST",
      cookie: raceCookie,
      body: {
        serviceId: beard.id,
        professionalId,
        date,
        time: afterTime,
        customerName: `Corrida ${index}`,
        customerPhone: `7499999021${index}`,
      },
    });
  }));
  const statuses = raced.map((item) => item.status).sort();
  assert.deepEqual(statuses, [201, 400]);
});

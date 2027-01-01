"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { csrfFetch } from "@/lib/client-csrf";
import { formatBRL } from "@/lib/money";
import { formatBrazilPhone } from "@/lib/phone";
import type { Professional, RoomType, ServiceItem, StoreSettings } from "@/lib/types";

type Catalog = {
  store: StoreSettings;
  rooms?: RoomType[];
  services?: ServiceItem[];
  professionals?: Professional[];
};

export function BookingApp({ slug }: { slug: string }) {
  const [data, setData] = useState<Catalog | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/loja/${slug}/catalog`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Não foi possível abrir esta página.");
        return res.json() as Promise<Catalog>;
      })
      .then((payload) => {
        setData(payload);
        document.documentElement.style.setProperty("--brand", payload.store.primaryColor);
        document.documentElement.style.setProperty("--accent", payload.store.accentColor);
        document.title = payload.store.name;
      })
      .catch((err: Error) => setError(err.message));
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, [slug]);

  if (error) return <main className="track"><p className="error">{error}</p></main>;
  if (!data) return <main className="track"><p>Abrindo…</p></main>;
  const store = data.store;

  return (
    <main>
      <header className="store-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="cover" src={store.coverUrl || "/food/cover.jpg"} alt="" />
        <div className="hero-inner">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="logo" src={store.logoUrl || "/food/logo.jpg"} alt={`Logo ${store.name}`} />
          <div className="hero-copy">
            <h1>{store.name}</h1>
            <p>{store.tagline}</p>
            <div className="meta-row">
              <span className="pill">{store.hoursLabel}</span>
              {store.address && <span className="pill">{store.address}</span>}
              {store.phone && <span className="pill">{formatBrazilPhone(store.phone)}</span>}
            </div>
          </div>
        </div>
      </header>
      <div className="menu-wrap">
        {store.kind === "reservations" ? <ReserveForm slug={slug} rooms={data.rooms ?? []} /> : <AppointForm slug={slug} services={data.services ?? []} professionals={data.professionals ?? []} />}
        <p className="muted" style={{ marginTop: 28 }}>{store.address} {store.city}</p>
      </div>
    </main>
  );
}

function ReserveForm({ slug, rooms }: { slug: string; rooms: RoomType[] }) {
  const router = useRouter();
  const [roomId, setRoomId] = useState(rooms[0]?.id ?? 0);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState("2");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    setError("");
    try {
      const res = await csrfFetch(`/api/loja/${slug}/reservations`, {
        method: "POST",
        body: JSON.stringify({ roomId, checkIn, checkOut, guests: Number(guests), customerName: name, customerPhone: phone, notes }),
      });
      const payload = await res.json() as { token?: string; error?: string };
      if (!res.ok || !payload.token) throw new Error(payload.error || "Não foi possível enviar.");
      router.push(`/loja/${slug}/reserva/${payload.token}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h2>Pedir reserva</h2>
      <p className="muted">Os valores abaixo são de demonstração. A pousada confirma ou recusa o pedido.</p>
      <div className="item-grid">
        {rooms.map((room) => (
          <button type="button" key={room.id} className={`item-card ${roomId === room.id ? "picked" : ""}`} onClick={() => setRoomId(room.id)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={room.photoUrl || "/food/cover.jpg"} alt={room.name} />
            <div>
              <h3>{room.name}</h3>
              <p>{room.description}</p>
              <div className="price">{formatBRL(room.priceCents)} · até {room.capacity} hóspedes</div>
            </div>
          </button>
        ))}
      </div>
      <label className="field"><span>Entrada</span><input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} required /></label>
      <label className="field"><span>Saída</span><input type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} required /></label>
      <label className="field"><span>Hóspedes</span><input value={guests} onChange={(e) => setGuests(e.target.value)} inputMode="numeric" /></label>
      <label className="field"><span>Seu nome</span><input value={name} onChange={(e) => setName(e.target.value)} required /></label>
      <label className="field"><span>WhatsApp com DDD</span><input value={phone} onChange={(e) => setPhone(e.target.value)} required /></label>
      <label className="field"><span>Observação</span><textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      {error && <p className="error">{error}</p>}
      <button className="primary" style={{ marginTop: 12 }} disabled={sending}>{sending ? "Enviando…" : "Pedir reserva"}</button>
    </form>
  );
}

function AppointForm({ slug, services, professionals }: { slug: string; services: ServiceItem[]; professionals: Professional[] }) {
  const router = useRouter();
  const [serviceId, setServiceId] = useState(services[0]?.id ?? 0);
  const [professionalId, setProfessionalId] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!date || !serviceId) return;
    const params = new URLSearchParams({ date, serviceId: String(serviceId) });
    if (professionalId) params.set("professionalId", professionalId);
    fetch(`/api/loja/${slug}/appointments?${params}`)
      .then((res) => res.json())
      .then((payload: { slots?: string[] }) => {
        setSlots(payload.slots ?? []);
        setTime("");
      })
      .catch(() => setSlots([]));
  }, [slug, date, serviceId, professionalId]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    setError("");
    try {
      const res = await csrfFetch(`/api/loja/${slug}/appointments`, {
        method: "POST",
        body: JSON.stringify({
          serviceId,
          professionalId: professionalId ? Number(professionalId) : null,
          date,
          time,
          customerName: name,
          customerPhone: phone,
          notes,
        }),
      });
      const payload = await res.json() as { token?: string; error?: string };
      if (!res.ok || !payload.token) throw new Error(payload.error || "Não foi possível agendar.");
      router.push(`/loja/${slug}/agendamento/${payload.token}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível agendar.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h2>Agendar horário</h2>
      <p className="muted">Os serviços e valores são de demonstração. O estabelecimento confirma o horário.</p>
      <div className="item-grid">
        {services.map((service) => (
          <button type="button" key={service.id} className={`item-card ${serviceId === service.id ? "picked" : ""}`} onClick={() => setServiceId(service.id)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={service.photoUrl || "/food/cover.jpg"} alt={service.name} />
            <div>
              <h3>{service.name}</h3>
              <p>{service.description}</p>
              <div className="price">{formatBRL(service.priceCents)} · {service.durationMinutes} min</div>
            </div>
          </button>
        ))}
      </div>
      {professionals.length > 0 && (
        <label className="field">
          <span>Profissional (opcional)</span>
          <select value={professionalId} onChange={(e) => setProfessionalId(e.target.value)}>
            <option value="">Qualquer um disponível</option>
            {professionals.map((pro) => <option key={pro.id} value={pro.id}>{pro.name}</option>)}
          </select>
        </label>
      )}
      <label className="field"><span>Data</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
      <div className="choice-row" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(88px, 1fr))" }}>
        {slots.map((slot) => (
          <button type="button" key={slot} className={time === slot ? "active" : ""} onClick={() => setTime(slot)}>{slot}</button>
        ))}
      </div>
      {date && slots.length === 0 && <p className="muted">Não há horário livre neste dia.</p>}
      <label className="field"><span>Seu nome</span><input value={name} onChange={(e) => setName(e.target.value)} required /></label>
      <label className="field"><span>WhatsApp com DDD</span><input value={phone} onChange={(e) => setPhone(e.target.value)} required /></label>
      <label className="field"><span>Observação</span><textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      {error && <p className="error">{error}</p>}
      <button className="primary" style={{ marginTop: 12 }} disabled={sending || !time}>{sending ? "Enviando…" : "Pedir horário"}</button>
    </form>
  );
}

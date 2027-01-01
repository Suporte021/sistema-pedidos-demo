"use client";

import { useEffect, useState } from "react";
import { formatBRL } from "@/lib/money";
import { APPOINTMENT_LABEL, RESERVATION_LABEL, STATUS_FLOW, STATUS_LABEL, type AppointmentStatus, type PublicOrder, type ReservationStatus } from "@/lib/types";

type Payload = Record<string, unknown> & { kind?: string; error?: string };

function formatDay(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-");
  return day && month && year ? `${day}/${month}/${year}` : value;
}

function formatWhen(value: string) {
  const [day, time] = value.split("T");
  return `${formatDay(day)}${time ? ` às ${time}` : ""}`;
}

export function StatusApp({ slug, token }: { slug: string; token: string }) {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      const res = await fetch(`/api/loja/${slug}/status/${token}`);
      const payload = await res.json() as Payload;
      if (!alive) return;
      if (!res.ok) {
        setError(payload.error || "Não encontrado.");
        return;
      }
      setData(payload);
    }
    load().catch(() => setError("Não foi possível acompanhar."));
    const timer = window.setInterval(() => { load().catch(() => undefined); }, 4000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [slug, token]);

  if (error) return <main className="track"><p className="error">{error}</p></main>;
  if (!data) return <main className="track"><p>Atualizando…</p></main>;

  if (data.kind === "reservations") {
    const status = data.status as ReservationStatus;
    return (
      <main className="track">
        <div className="track-card">
          <p className="muted">Reserva</p>
          <h1>{String(data.roomName)}</h1>
          <p>Olá, {String(data.customerName)}. Esta página atualiza sozinha.</p>
          <p><strong>{RESERVATION_LABEL[status]}</strong></p>
          <p>{formatDay(String(data.checkIn))} até {formatDay(String(data.checkOut))} · {String(data.guests)} hóspede(s)</p>
          {typeof data.whatsappUrl === "string" && data.whatsappUrl && (
            <a className="ghost" href={data.whatsappUrl} target="_blank" rel="noreferrer">Avisar também no WhatsApp</a>
          )}
          <a href={`/loja/${slug}`} className="ghost" style={{ display: "inline-block", marginTop: 12 }}>Voltar</a>
        </div>
      </main>
    );
  }

  if (data.kind === "appointments") {
    const status = data.status as AppointmentStatus;
    return (
      <main className="track">
        <div className="track-card">
          <p className="muted">Agendamento</p>
          <h1>{String(data.serviceName)}</h1>
          <p>Olá, {String(data.customerName)}. Esta página atualiza sozinha.</p>
          <p><strong>{APPOINTMENT_LABEL[status]}</strong></p>
          <p>{formatWhen(String(data.startsAt))}{data.professionalName ? ` · ${String(data.professionalName)}` : ""}</p>
          {typeof data.whatsappUrl === "string" && data.whatsappUrl && (
            <a className="ghost" href={data.whatsappUrl} target="_blank" rel="noreferrer">Avisar também no WhatsApp</a>
          )}
          <a href={`/loja/${slug}`} className="ghost" style={{ display: "inline-block", marginTop: 12 }}>Voltar</a>
        </div>
      </main>
    );
  }

  const order = data as unknown as PublicOrder;
  const current = STATUS_FLOW.indexOf(order.status);
  return (
    <main className="track">
      <div className="track-card">
        <p className="muted">{STATUS_LABEL[order.status]}</p>
        <h1>#{order.number}</h1>
        <p>Olá, {order.customerName}. Esta página atualiza sozinha enquanto a loja prepara o pedido.</p>
        <div className="steps">
          {STATUS_FLOW.map((status, index) => {
            const label = order.fulfillment === "pickup" && status === "saiu_para_entrega" ? "Pronto para retirada" : STATUS_LABEL[status];
            const done = order.status !== "cancelado" && current >= index;
            return (
              <div key={status} className={`step ${done ? "done" : ""}`}>
                <span className="dot" />
                <span>{label}</span>
              </div>
            );
          })}
        </div>
        {order.status === "cancelado" && <p className="error">Este pedido foi cancelado.</p>}
        {order.items.map((item, index) => (
          <div className="line" key={`${item.name}-${index}`}>
            <div>
              <strong>{item.quantity}x {item.name}</strong>
              <div className="muted">{item.options.map((option) => option.name).join(", ")}</div>
            </div>
            <span>{formatBRL(item.lineTotalCents)}</span>
          </div>
        ))}
        <div className="summary">
          <div><span>Total</span><strong>{formatBRL(order.totalCents)}</strong></div>
          <div><span>Pagamento</span><strong>{order.paymentMethod}</strong></div>
        </div>
        {order.whatsappUrl && (
          <>
            <a className="ghost" style={{ display: "block", textAlign: "center", textDecoration: "none", marginTop: 16 }} href={order.whatsappUrl} target="_blank" rel="noreferrer">
              Enviar também no WhatsApp
            </a>
            <p className="muted" style={{ marginTop: 10 }}>O pedido principal já chegou no painel da loja. O WhatsApp é só um extra.</p>
          </>
        )}
        <a href={`/loja/${slug}`} className="ghost" style={{ display: "inline-block", marginTop: 12, textDecoration: "none" }}>Voltar ao cardápio</a>
      </div>
    </main>
  );
}

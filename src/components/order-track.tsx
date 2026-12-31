"use client";

import { useEffect, useState } from "react";
import { formatBRL } from "@/lib/money";
import { STATUS_FLOW, STATUS_LABEL, type PublicOrder } from "@/lib/types";

export function OrderTrack({ token }: { token: string }) {
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      const res = await fetch(`/api/orders/${token}`);
      const payload = await res.json() as PublicOrder & { error?: string };
      if (!alive) return;
      if (!res.ok) {
        setError(payload.error || "Pedido não encontrado.");
        return;
      }
      setOrder(payload);
    }
    load().catch(() => setError("Não foi possível acompanhar o pedido."));
    const timer = window.setInterval(() => { load().catch(() => undefined); }, 5000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [token]);

  if (error) return <main className="track"><p className="error">{error}</p></main>;
  if (!order) return <main className="track"><p>Buscando seu pedido…</p></main>;

  const current = STATUS_FLOW.indexOf(order.status);

  return (
    <main className="track">
      <div className="track-card">
        <p className="muted">Pedido confirmado</p>
        <h1>#{order.number}</h1>
        <p>Olá, {order.customerName}. A cozinha já recebeu o seu pedido.</p>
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
          <div><span>Subtotal</span><strong>{formatBRL(order.subtotalCents)}</strong></div>
          <div><span>Taxa de entrega</span><strong>{formatBRL(order.deliveryFeeCents)}</strong></div>
          <div><span>Total</span><strong>{formatBRL(order.totalCents)}</strong></div>
          <div><span>Pagamento</span><strong>{order.paymentMethod}</strong></div>
        </div>
        <a className="primary" style={{ display: "block", textAlign: "center", textDecoration: "none", marginTop: 16 }} href={order.whatsappUrl} target="_blank" rel="noreferrer">
          Enviar pedido no WhatsApp
        </a>
        <p className="muted" style={{ marginTop: 10 }}>Se a página não atualizar, o WhatsApp leva o pedido pronto para a loja.</p>
        <a href="/" className="ghost" style={{ display: "inline-block", marginTop: 12, textDecoration: "none" }}>Voltar ao cardápio</a>
      </div>
    </main>
  );
}

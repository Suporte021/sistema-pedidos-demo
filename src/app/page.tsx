"use client";

import { useEffect, useState } from "react";

type StoreCard = { slug: string; name: string; city: string; kind: string; tagline: string };

export default function HomePage() {
  const [stores, setStores] = useState<StoreCard[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/lojas")
      .then(async (res) => {
        if (!res.ok) throw new Error("Não foi possível abrir as lojas.");
        return res.json() as Promise<{ stores: StoreCard[] }>;
      })
      .then((payload) => setStores(payload.stores))
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <main className="track">
      <div className="track-card">
        <p className="muted">Plataforma de demonstração</p>
        <h1>Peça, reserve ou agende pelo celular</h1>
        <p>Cada negócio tem a própria página, o próprio painel e aviso de pedido novo. O WhatsApp fica como extra.</p>
        <p><a href="/admin">Entrar no painel da plataforma</a></p>
        {error && <p className="error">{error}</p>}
      </div>
      <div className="store-list">
        {stores.map((store) => (
          <a key={store.slug} className="panel store-link" href={`/loja/${store.slug}`}>
            <strong>{store.name}</strong>
            <span className="muted">{store.city} · {store.kind === "delivery" ? "Pedidos" : store.kind === "reservations" ? "Reservas" : "Agendamentos"}</span>
          </a>
        ))}
      </div>
    </main>
  );
}

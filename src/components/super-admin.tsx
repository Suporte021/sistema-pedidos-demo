"use client";

import { FormEvent, useEffect, useState } from "react";
import { csrfFetch } from "@/lib/client-csrf";

type StoreRow = {
  id: number;
  slug: string;
  kind: string;
  name: string;
  city: string;
  active: boolean;
  admin_user: string;
};

export function SuperAdminApp() {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [localDemo, setLocalDemo] = useState(false);
  const [user, setUser] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [stores, setStores] = useState<StoreRow[]>([]);
  const [created, setCreated] = useState("");
  const [draft, setDraft] = useState({ name: "", slug: "", kind: "delivery" });

  async function load() {
    const res = await fetch("/api/super/stores");
    if (res.status === 401) {
      setAuthed(false);
      return;
    }
    const payload = await res.json() as { stores: StoreRow[] };
    setStores(payload.stores ?? []);
  }

  useEffect(() => {
    fetch("/api/admin/session")
      .then((res) => res.json())
      .then((payload: { authenticated: boolean; role: string | null; localDemo: boolean }) => {
        setAuthed(payload.authenticated && payload.role === "super");
        setLocalDemo(payload.localDemo);
        setReady(true);
        if (payload.authenticated && payload.role === "super") load().catch(() => undefined);
      })
      .catch(() => setReady(true));
  }, []);

  async function login(event: FormEvent) {
    event.preventDefault();
    setError("");
    const res = await csrfFetch("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({ role: "super", user, password }),
    });
    const payload = await res.json() as { error?: string };
    if (!res.ok) {
      setError(payload.error || "Não foi possível entrar.");
      return;
    }
    setAuthed(true);
    await load();
  }

  if (!ready) return <main className="admin"><p>Abrindo…</p></main>;
  if (!authed) {
    return (
      <main className="login-box">
        <div className="panel">
          <h1>Plataforma</h1>
          <p className="muted">Painel para criar e cuidar das lojas.</p>
          {localDemo && <p className="banner">Neste computador, usuário <strong>admin</strong> e senha <strong>sabor-local</strong>.</p>}
          <form onSubmit={login}>
            <label className="field"><span>Usuário</span><input value={user} onChange={(e) => setUser(e.target.value)} /></label>
            <label className="field"><span>Senha</span><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            {error && <p className="error">{error}</p>}
            <button className="primary" style={{ marginTop: 12 }}>Entrar</button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="admin">
      <div className="row-actions" style={{ justifyContent: "space-between" }}>
        <div>
          <h1>Lojas</h1>
          <p className="muted">Crie uma loja nova e passe o link e a senha para o dono.</p>
        </div>
        <button className="ghost" onClick={async () => { await csrfFetch("/api/admin/logout", { method: "POST" }); setAuthed(false); }}>Sair</button>
      </div>
      {created && <p className="banner">{created}</p>}
      <form className="panel" onSubmit={async (event) => {
        event.preventDefault();
        const res = await csrfFetch("/api/super/stores", { method: "POST", body: JSON.stringify(draft) });
        const payload = await res.json() as { error?: string; slug?: string; password?: string };
        if (!res.ok) {
          setCreated(payload.error || "Não foi possível criar.");
          return;
        }
        setCreated(`Loja criada. Link: /loja/${payload.slug}/admin · usuário dono · senha gerada: ${payload.password}. Anote agora; ela não aparece de novo.`);
        setDraft({ name: "", slug: "", kind: "delivery" });
        await load();
      }}>
        <h2>Nova loja</h2>
        <label className="field"><span>Nome</span><input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
        <label className="field"><span>Endereço curto</span><input value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} placeholder="minha-loja" /></label>
        <label className="field">
          <span>Tipo</span>
          <select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })}>
            <option value="delivery">Pedidos</option>
            <option value="reservations">Reservas</option>
            <option value="appointments">Agendamentos</option>
          </select>
        </label>
        <button className="primary" style={{ marginTop: 10 }}>Criar loja</button>
      </form>
      {stores.map((store) => (
        <article className="panel" key={store.id}>
          <strong>{store.name}</strong>
          <div className="muted">/loja/{store.slug} · {store.kind === "reservations" ? "Reservas" : store.kind === "appointments" ? "Agendamentos" : "Pedidos"} · usuário {store.admin_user}</div>
          <div className="row-actions" style={{ marginTop: 8 }}>
            <a className="ghost" href={`/loja/${store.slug}`}>Abrir loja</a>
            <a className="ghost" href={`/loja/${store.slug}/admin`}>Painel da loja</a>
            <button className="ghost" onClick={async () => {
              const res = await csrfFetch(`/api/super/stores/${store.id}`, { method: "PATCH", body: JSON.stringify({ resetPassword: true }) });
              const payload = await res.json() as { password?: string };
              setCreated(`Nova senha de ${store.name}: ${payload.password}. Anote agora.`);
            }}>Gerar nova senha</button>
            <button className="ghost" onClick={async () => {
              await csrfFetch(`/api/super/stores/${store.id}`, { method: "PATCH", body: JSON.stringify({ active: !store.active }) });
              await load();
            }}>{store.active ? "Desativar" : "Ativar"}</button>
          </div>
        </article>
      ))}
    </main>
  );
}

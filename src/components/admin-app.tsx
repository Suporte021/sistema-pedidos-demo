"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { formatBRL, parseMoneyToCents } from "@/lib/money";
import { formatBrazilPhone } from "@/lib/phone";
import { STATUS_LABEL, type Hours, type MenuCategory, type OrderStatus, type StoreSettings } from "@/lib/types";

type AdminOrder = {
  id: number;
  number: number;
  status: OrderStatus;
  fulfillment: "delivery" | "pickup";
  customerName: string;
  customerPhone: string;
  street: string;
  numberAddr: string;
  neighborhood: string;
  complement: string;
  reference: string;
  paymentMethod: string;
  notes: string;
  totalCents: number;
  paid: boolean;
  createdAt: string;
  whatsappUrl: string;
  items: { name: string; quantity: number; options: { name: string }[]; observation: string; lineTotalCents: number }[];
};

type Tab = "pedidos" | "cardapio" | "loja";

const NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  recebido: "em_preparo",
  em_preparo: "saiu_para_entrega",
  saiu_para_entrega: "entregue",
};

export function AdminApp() {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [localDemo, setLocalDemo] = useState(false);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  useEffect(() => {
    fetch("/api/admin/session")
      .then((res) => res.json())
      .then((payload: { authenticated: boolean; localDemo: boolean }) => {
        setAuthed(payload.authenticated);
        setLocalDemo(payload.localDemo);
        setReady(true);
      })
      .catch(() => setReady(true));
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  async function login(event: FormEvent) {
    event.preventDefault();
    setLoginError("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const payload = await res.json() as { error?: string };
    if (!res.ok) {
      setLoginError(payload.error || "Não foi possível entrar.");
      return;
    }
    setAuthed(true);
  }

  if (!ready) return <main className="admin"><p>Abrindo o painel…</p></main>;

  if (!authed) {
    return (
      <main className="login-box">
        <div className="panel">
          <h1>Painel da loja</h1>
          <p className="muted">Entre com a senha do responsável para ver os pedidos.</p>
          {localDemo && <p className="banner">Neste computador de teste, a senha local é <strong>sabor-local</strong>. No site publicado, use a senha gerada no cartão de segredos.</p>}
          <form onSubmit={login}>
            <label className="field">
              <span>Senha</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            </label>
            {loginError && <p className="error">{loginError}</p>}
            <button className="primary" style={{ marginTop: 12 }}>Entrar</button>
          </form>
        </div>
      </main>
    );
  }

  return <AdminHome onLogout={() => setAuthed(false)} />;
}

function AdminHome({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<Tab>("pedidos");
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [today, setToday] = useState({ orders: 0, revenueCents: 0 });
  const [selected, setSelected] = useState<AdminOrder | null>(null);
  const [alertOn, setAlertOn] = useState(false);
  const known = useRef<Set<number> | null>(null);

  async function loadOrders() {
    const res = await fetch("/api/admin/orders");
    if (res.status === 401) {
      onLogout();
      return;
    }
    const payload = await res.json() as { orders: AdminOrder[]; today: { orders: number; revenueCents: number } };
    const ids = new Set(payload.orders.map((order) => order.id));
    if (known.current) {
      const fresh = payload.orders.filter((order) => !known.current?.has(order.id) && order.status === "recebido");
      if (fresh.length > 0) announce(fresh[0]);
    }
    known.current = ids;
    setOrders(payload.orders);
    setToday(payload.today);
    setSelected((current) => current ? payload.orders.find((order) => order.id === current.id) ?? current : null);
  }

  useEffect(() => {
    loadOrders().catch(() => undefined);
    const timer = window.setInterval(() => { loadOrders().catch(() => undefined); }, 4000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function announce(order: AdminOrder) {
    const audio = new Audio("/notify.wav");
    audio.play().catch(() => undefined);
    if (Notification.permission === "granted") {
      new Notification(`Novo pedido #${order.number}`, { body: `${order.customerName} · ${formatBRL(order.totalCents)}`, icon: "/icon-192.png" });
    }
  }

  async function enableAlerts() {
    setAlertOn(true);
    if ("Notification" in window) await Notification.requestPermission();
    const reg = await navigator.serviceWorker.ready;
    const keyRes = await fetch("/api/admin/push");
    if (!keyRes.ok) return;
    const { publicKey } = await keyRes.json() as { publicKey: string };
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
    await fetch("/api/admin/push", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(sub.toJSON()),
    });
  }

  async function updateOrder(id: number, body: { status?: OrderStatus; paid?: boolean }) {
    await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    await loadOrders();
  }

  return (
    <main className="admin">
      <div className="row-actions" style={{ justifyContent: "space-between" }}>
        <div>
          <h1>Painel</h1>
          <p className="muted">Pedidos ao vivo, cardápio e dados da loja.</p>
        </div>
        <button className="ghost" onClick={async () => { await fetch("/api/admin/logout", { method: "POST" }); onLogout(); }}>Sair</button>
      </div>

      <div className="stats">
        <div className="stat"><span className="muted">Pedidos hoje</span><strong>{today.orders}</strong></div>
        <div className="stat"><span className="muted">Faturamento hoje</span><strong>{formatBRL(today.revenueCents)}</strong></div>
      </div>

      <div className="panel" style={{ marginTop: 12 }}>
        <p style={{ marginTop: 0 }}>Para o celular avisar como um aplicativo, instale esta página na tela inicial e ative os alertas.</p>
        <button className="primary" onClick={() => enableAlerts().catch(() => undefined)}>
          {alertOn ? "Alertas ativados" : "Ativar som e notificação"}
        </button>
      </div>

      <div className="tabs">
        <button className={tab === "pedidos" ? "active" : ""} onClick={() => setTab("pedidos")}>Pedidos</button>
        <button className={tab === "cardapio" ? "active" : ""} onClick={() => setTab("cardapio")}>Cardápio</button>
        <button className={tab === "loja" ? "active" : ""} onClick={() => setTab("loja")}>Loja</button>
      </div>

      {tab === "pedidos" && (
        <>
          {orders.length === 0 && <p className="muted">Nenhum pedido ainda.</p>}
          {orders.map((order) => (
            <article className="panel order-card" key={order.id}>
              <div className="row-actions" style={{ justifyContent: "space-between" }}>
                <strong>#{order.number} · {order.customerName}</strong>
                <span>{STATUS_LABEL[order.status]}</span>
              </div>
              <span className="muted">{formatBrazilPhone(order.customerPhone)} · {formatBRL(order.totalCents)} · {order.paid ? "Pago" : "A receber"}</span>
              <button className="ghost" onClick={() => setSelected(order)}>Ver detalhes</button>
            </article>
          ))}
        </>
      )}

      {tab === "cardapio" && <MenuAdmin />}
      {tab === "loja" && <StoreAdmin />}

      {selected && (
        <>
          <button className="sheet-backdrop" aria-label="Fechar pedido" onClick={() => setSelected(null)} />
          <div className="sheet">
            <h2>Pedido #{selected.number}</h2>
            <p>{selected.customerName} · {formatBrazilPhone(selected.customerPhone)}</p>
            <p className="muted">
              {selected.fulfillment === "delivery"
                ? `${selected.street}, ${selected.numberAddr} — ${selected.neighborhood}`
                : "Retirada no local"}
            </p>
            {selected.complement && <p className="muted">Complemento: {selected.complement}</p>}
            {selected.reference && <p className="muted">Referência: {selected.reference}</p>}
            <p>{selected.paymentMethod}</p>
            {selected.notes && <p>Obs.: {selected.notes}</p>}
            {selected.items.map((item, index) => (
              <div className="line" key={`${item.name}-${index}`}>
                <div>
                  <strong>{item.quantity}x {item.name}</strong>
                  <div className="muted">{item.options.map((option) => option.name).join(", ")}</div>
                  {item.observation && <div className="muted">{item.observation}</div>}
                </div>
                <span>{formatBRL(item.lineTotalCents)}</span>
              </div>
            ))}
            <p><strong>Total {formatBRL(selected.totalCents)}</strong></p>
            <div className="row-actions">
              {NEXT[selected.status] && (
                <button className="primary" onClick={() => updateOrder(selected.id, { status: NEXT[selected.status] })}>
                  Marcar como {STATUS_LABEL[NEXT[selected.status]!]}
                </button>
              )}
              <button className="ghost" onClick={() => updateOrder(selected.id, { paid: !selected.paid })}>
                {selected.paid ? "Marcar como não pago" : "Marcar como pago"}
              </button>
              {selected.status !== "cancelado" && selected.status !== "entregue" && (
                <button className="danger" onClick={() => updateOrder(selected.id, { status: "cancelado" })}>Cancelar</button>
              )}
              <a className="ghost" href={selected.whatsappUrl} target="_blank" rel="noreferrer">WhatsApp do cliente</a>
            </div>
          </div>
        </>
      )}
    </main>
  );
}

function MenuAdmin() {
  const [categories, setCategories] = useState<{ id: number; name: string; active: boolean }[]>([]);
  const [menu, setMenu] = useState<MenuCategory[]>([]);
  const [message, setMessage] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [draft, setDraft] = useState({ name: "", description: "", price: "", categoryId: "", photoUrl: "" });

  async function load() {
    const res = await fetch("/api/admin/menu");
    const payload = await res.json() as { categories: { id: number; name: string; active: boolean }[]; menu: MenuCategory[] };
    setCategories(payload.categories);
    setMenu(payload.menu);
  }

  useEffect(() => { load().catch(() => setMessage("Não foi possível abrir o cardápio.")); }, []);

  async function addCategory(event: FormEvent) {
    event.preventDefault();
    await fetch("/api/admin/menu", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "category", name: newCategory }),
    });
    setNewCategory("");
    await load();
  }

  async function addItem(event: FormEvent) {
    event.preventDefault();
    const priceCents = parseMoneyToCents(draft.price);
    const res = await fetch("/api/admin/menu", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind: "item",
        name: draft.name,
        description: draft.description,
        priceCents,
        categoryId: Number(draft.categoryId),
        photoUrl: draft.photoUrl,
      }),
    });
    const payload = await res.json() as { error?: string };
    setMessage(res.ok ? "Item adicionado." : payload.error || "Não foi possível adicionar.");
    if (res.ok) setDraft({ name: "", description: "", price: "", categoryId: draft.categoryId, photoUrl: "" });
    await load();
  }

  async function upload(file: File, apply: (url: string) => void) {
    const form = new FormData();
    form.set("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: form });
    const payload = await res.json() as { url?: string; error?: string };
    if (!res.ok || !payload.url) {
      setMessage(payload.error || "Falha no envio da foto.");
      return;
    }
    apply(payload.url);
  }

  return (
    <>
      {message && <p className="banner">{message}</p>}
      <form className="panel" onSubmit={addCategory}>
        <h2>Nova categoria</h2>
        <label className="field"><span>Nome</span><input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} /></label>
        <button className="primary" style={{ marginTop: 10 }}>Adicionar categoria</button>
      </form>
      <form className="panel" onSubmit={addItem}>
        <h2>Novo item</h2>
        <label className="field"><span>Nome</span><input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
        <label className="field"><span>Descrição</span><textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></label>
        <label className="field"><span>Preço</span><input value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} placeholder="29,90" /></label>
        <label className="field">
          <span>Categoria</span>
          <select value={draft.categoryId} onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}>
            <option value="">Escolha</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Foto</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file, (url) => setDraft((current) => ({ ...current, photoUrl: url })));
          }} />
        </label>
        <button className="primary" style={{ marginTop: 10 }}>Adicionar item</button>
      </form>
      {menu.map((category) => (
        <section className="panel" key={category.id}>
          <div className="row-actions" style={{ justifyContent: "space-between" }}>
            <h2 style={{ margin: 0 }}>{category.name}</h2>
            <button className="ghost" onClick={async () => {
              await fetch(`/api/admin/menu/${category.id}?kind=category`, { method: "DELETE" });
              await load();
            }}>Apagar categoria</button>
          </div>
          {category.items.map((item) => (
            <ItemEditor key={item.id} item={item} categories={categories} onSaved={load} onUpload={upload} />
          ))}
        </section>
      ))}
    </>
  );
}

function ItemEditor({
  item, categories, onSaved, onUpload,
}: {
  item: MenuCategory["items"][number];
  categories: { id: number; name: string }[];
  onSaved: () => Promise<void>;
  onUpload: (file: File, apply: (url: string) => void) => Promise<void>;
}) {
  const [name, setName] = useState(item.name);
  const [description, setDescription] = useState(item.description);
  const [price, setPrice] = useState((item.priceCents / 100).toFixed(2).replace(".", ","));
  const [photoUrl, setPhotoUrl] = useState(item.photoUrl);
  const [categoryId, setCategoryId] = useState(String(item.categoryId));
  const addons = item.groups.find((group) => group.name === "Adicionais");
  const [addonText, setAddonText] = useState(
    addons ? addons.options.map((option) => `${option.name}|${(option.priceCents / 100).toFixed(2).replace(".", ",")}`).join("\n") : "",
  );

  return (
    <div className="panel" style={{ background: "white" }}>
      <label className="field"><span>Nome</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="field"><span>Descrição</span><textarea value={description} onChange={(e) => setDescription(e.target.value)} /></label>
      <label className="field"><span>Preço</span><input value={price} onChange={(e) => setPrice(e.target.value)} /></label>
      <label className="field">
        <span>Categoria</span>
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </label>
      <label className="field">
        <span>Adicionais, um por linha: nome|preço</span>
        <textarea value={addonText} onChange={(e) => setAddonText(e.target.value)} placeholder={"Bacon|5,00\nOvo|3,00"} />
      </label>
      <label className="field">
        <span>Trocar foto</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onUpload(file, setPhotoUrl);
        }} />
      </label>
      <div className="row-actions" style={{ marginTop: 10 }}>
        <button className="primary" onClick={async () => {
          await fetch(`/api/admin/menu/${item.id}`, {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              name, description, priceCents: parseMoneyToCents(price), photoUrl, categoryId: Number(categoryId), addons: addonText,
            }),
          });
          await onSaved();
        }}>Salvar</button>
        <button className="ghost" onClick={async () => {
          await fetch(`/api/admin/menu/${item.id}`, {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ available: !item.available }),
          });
          await onSaved();
        }}>{item.available ? "Pausar item" : "Reativar item"}</button>
        <button className="danger" onClick={async () => {
          await fetch(`/api/admin/menu/${item.id}`, { method: "DELETE" });
          await onSaved();
        }}>Apagar</button>
      </div>
    </div>
  );
}

function StoreAdmin() {
  const [store, setStore] = useState<StoreSettings | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/admin/settings").then((res) => res.json()).then(setStore).catch(() => setMessage("Não foi possível abrir os dados da loja."));
  }, []);

  if (!store) return <p>{message || "Carregando…"}</p>;

  function set<K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) {
    setStore((current) => current ? { ...current, [key]: value } : current);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!store) return;
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(store),
    });
    const payload = await res.json() as { error?: string };
    setMessage(res.ok ? "Dados da loja salvos. O cardápio público já usa essas informações." : payload.error || "Não foi possível salvar.");
  }

  async function upload(file: File, key: "logoUrl" | "coverUrl") {
    const form = new FormData();
    form.set("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: form });
    const payload = await res.json() as { url?: string; error?: string };
    if (payload.url) set(key, payload.url);
    else setMessage(payload.error || "Falha no envio.");
  }

  const days = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

  return (
    <form className="panel" onSubmit={save}>
      <h2>Dados da loja</h2>
      <p className="muted">Para usar este sistema em outro restaurante, troque nome, fotos, cores, WhatsApp, taxa e cardápio aqui.</p>
      {message && <p className="banner">{message}</p>}
      <label className="field"><span>Nome</span><input value={store.name} onChange={(e) => set("name", e.target.value)} /></label>
      <label className="field"><span>Frase</span><input value={store.tagline} onChange={(e) => set("tagline", e.target.value)} /></label>
      <label className="field"><span>WhatsApp</span><input value={store.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} /></label>
      <label className="field"><span>Telefone</span><input value={store.phone} onChange={(e) => set("phone", e.target.value)} /></label>
      <label className="field"><span>Endereço</span><input value={store.address} onChange={(e) => set("address", e.target.value)} /></label>
      <label className="field"><span>Cidade</span><input value={store.city} onChange={(e) => set("city", e.target.value)} /></label>
      <label className="field"><span>Chave Pix</span><input value={store.pixKey} onChange={(e) => set("pixKey", e.target.value)} /></label>
      <label className="field"><span>Taxa de entrega (R$)</span><input value={(store.deliveryFeeCents / 100).toFixed(2).replace(".", ",")} onChange={(e) => set("deliveryFeeCents", parseMoneyToCents(e.target.value) ?? 0)} /></label>
      <label className="field"><span>Pedido mínimo (R$)</span><input value={(store.minOrderCents / 100).toFixed(2).replace(".", ",")} onChange={(e) => set("minOrderCents", parseMoneyToCents(e.target.value) ?? 0)} /></label>
      <label className="field"><span>Cor principal</span><input type="color" value={store.primaryColor} onChange={(e) => set("primaryColor", e.target.value)} /></label>
      <label className="field"><span>Cor de destaque</span><input type="color" value={store.accentColor} onChange={(e) => set("accentColor", e.target.value)} /></label>
      <label className="field"><span>Logo</span><input type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (file) upload(file, "logoUrl"); }} /></label>
      <label className="field"><span>Foto de capa</span><input type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (file) upload(file, "coverUrl"); }} /></label>
      <label className="choice">
        <span>Loja aberta para pedidos</span>
        <input type="checkbox" checked={store.isOpen} onChange={(e) => set("isOpen", e.target.checked)} />
      </label>
      {days.map((label, index) => {
        const key = String(index);
        const day = store.hours[key] ?? { open: "11:00", close: "22:00" };
        return (
          <div className="field" key={key}>
            <span>{label}</span>
            <label className="choice">
              <span>Fechado neste dia</span>
              <input type="checkbox" checked={Boolean(day.closed)} onChange={(e) => setHours(store.hours, key, { ...day, closed: e.target.checked }, (hours) => set("hours", hours))} />
            </label>
            <input type="time" value={day.open ?? "11:00"} onChange={(e) => setHours(store.hours, key, { ...day, open: e.target.value }, (hours) => set("hours", hours))} />
            <input type="time" value={day.close ?? "22:00"} onChange={(e) => setHours(store.hours, key, { ...day, close: e.target.value }, (hours) => set("hours", hours))} />
          </div>
        );
      })}
      <button className="primary" style={{ marginTop: 12 }}>Salvar loja</button>
    </form>
  );
}

function setHours(hours: Hours, key: string, day: Hours[string], apply: (hours: Hours) => void) {
  apply({ ...hours, [key]: day });
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}

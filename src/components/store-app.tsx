"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { csrfFetch } from "@/lib/client-csrf";
import { formatBRL } from "@/lib/money";
import type { CartLine, MenuCategory, MenuItem, StoreSettings } from "@/lib/types";

type MenuResponse = { store: StoreSettings; categories: MenuCategory[] };

function lineKey(itemId: number, optionIds: number[], observation: string) {
  return `${itemId}:${[...optionIds].sort((a, b) => a - b).join(",")}:${observation}`;
}

export function StoreApp({ slug = "sabor-da-chapada" }: { slug?: string }) {
  const router = useRouter();
  const cartKey = `cart-${slug}`;
  const [data, setData] = useState<MenuResponse | null>(null);
  const [error, setError] = useState("");
  const [active, setActive] = useState<number | null>(null);
  const [item, setItem] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem(cartKey);
    if (saved) {
      try { setCart(JSON.parse(saved) as CartLine[]); } catch { /* ignore broken cart */ }
    }
    fetch(`/api/loja/${slug}/catalog`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Não foi possível abrir o cardápio.");
        return res.json() as Promise<MenuResponse>;
      })
      .then((payload) => {
        setData(payload);
        setActive(payload.categories[0]?.id ?? null);
        document.documentElement.style.setProperty("--brand", payload.store.primaryColor);
        document.documentElement.style.setProperty("--accent", payload.store.accentColor);
        document.title = `${payload.store.name} — peça pelo celular`;
      })
      .catch((err: Error) => setError(err.message));
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, [slug, cartKey]);

  useEffect(() => {
    localStorage.setItem(cartKey, JSON.stringify(cart));
  }, [cart, cartKey]);

  const subtotal = cart.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0);
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);

  if (error) return <main className="track"><p className="error">{error}</p></main>;
  if (!data) return <main className="track"><p>Abrindo o cardápio…</p></main>;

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
              <span className={`pill ${store.openNow ? "open" : "closed"}`}>{store.openNow ? "Aberto agora" : "Fechado"}</span>
              <span className="pill">{store.hoursLabel}</span>
              <span className="pill">Entrega {formatBRL(store.deliveryFeeCents)}</span>
              <span className="pill">Mínimo {formatBRL(store.minOrderCents)}</span>
            </div>
          </div>
        </div>
      </header>

      <nav className="cats" aria-label="Categorias">
        {data.categories.map((category) => (
          <button
            key={category.id}
            className={active === category.id ? "active" : ""}
            onClick={() => {
              setActive(category.id);
              document.getElementById(`cat-${category.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            {category.name}
          </button>
        ))}
      </nav>

      <div className="menu-wrap">
        {!store.openNow && (
          <p className="error">A loja está fechada agora. Você pode olhar o cardápio, mas o pedido só sai no horário.</p>
        )}
        {data.categories.map((category) => (
          <section key={category.id} id={`cat-${category.id}`} className="menu-section">
            <h2>{category.name}</h2>
            <div className="item-grid">
              {category.items.map((menuItem) => (
                <button key={menuItem.id} className="item-card" onClick={() => setItem(menuItem)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={menuItem.photoUrl || "/food/mesa.jpg"} alt={menuItem.name} />
                  <div>
                    <h3>{menuItem.name}</h3>
                    <p>{menuItem.description}</p>
                    <div className="price">{formatBRL(menuItem.priceCents)}</div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ))}
        <p className="muted" style={{ marginTop: 28 }}>
          {store.address} · {store.city}
        </p>
      </div>

      {count > 0 && !cartOpen && !item && (
        <button className="cart-bar" onClick={() => { setCheckout(false); setCartOpen(true); }}>
          <span>{count} {count === 1 ? "item" : "itens"}</span>
          <strong>Ver sacola · {formatBRL(subtotal)}</strong>
        </button>
      )}

      {item && (
        <ItemSheet
          item={item}
          onClose={() => setItem(null)}
          onAdd={(line) => {
            setCart((current) => {
              const existing = current.find((entry) => entry.key === line.key);
              if (!existing) return [...current, line];
              return current.map((entry) => entry.key === line.key ? { ...entry, quantity: entry.quantity + line.quantity } : entry);
            });
            setItem(null);
          }}
        />
      )}

      {cartOpen && (
        <CartSheet
          slug={slug}
          store={store}
          cart={cart}
          checkout={checkout}
          onCheckout={() => setCheckout(true)}
          onBack={() => setCheckout(false)}
          onClose={() => setCartOpen(false)}
          onChange={setCart}
          onOrdered={(token) => {
            setCart([]);
            localStorage.removeItem(`cart-${slug}`);
            router.push(`/loja/${slug}/pedido/${token}`);
          }}
        />
      )}
    </main>
  );
}

function ItemSheet({ item, onClose, onAdd }: { item: MenuItem; onClose: () => void; onAdd: (line: CartLine) => void }) {
  const [qty, setQty] = useState(1);
  const [observation, setObservation] = useState("");
  const [picked, setPicked] = useState<Record<number, number[]>>({});
  const [error, setError] = useState("");

  const selected = useMemo(() => {
    return item.groups.flatMap((group) =>
      (picked[group.id] ?? []).map((id) => group.options.find((option) => option.id === id)).filter(Boolean),
    );
  }, [item.groups, picked]);

  const unit = item.priceCents + selected.reduce((sum, option) => sum + (option?.priceCents ?? 0), 0);

  function toggle(groupId: number, optionId: number, max: number) {
    setPicked((current) => {
      const list = current[groupId] ?? [];
      if (list.includes(optionId)) return { ...current, [groupId]: list.filter((id) => id !== optionId) };
      if (max === 1) return { ...current, [groupId]: [optionId] };
      if (list.length >= max) return current;
      return { ...current, [groupId]: [...list, optionId] };
    });
  }

  function add() {
    for (const group of item.groups) {
      const count = (picked[group.id] ?? []).length;
      const min = group.required ? Math.max(1, group.minSelect) : group.minSelect;
      if (count < min) {
        setError(`Escolha ${group.name.toLowerCase()}.`);
        return;
      }
    }
    const options = selected.map((option) => ({ id: option!.id, name: option!.name, priceCents: option!.priceCents }));
    onAdd({
      key: lineKey(item.id, options.map((option) => option.id), observation.trim()),
      itemId: item.id,
      name: item.name,
      photoUrl: item.photoUrl,
      quantity: qty,
      unitPriceCents: unit,
      options,
      observation: observation.trim(),
    });
  }

  return (
    <>
      <button className="sheet-backdrop" aria-label="Fechar" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={item.name}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="sheet-photo" src={item.photoUrl || "/food/mesa.jpg"} alt={item.name} />
        <h2>{item.name}</h2>
        <p className="muted">{item.description}</p>
        {item.groups.map((group) => (
          <div className="group" key={group.id}>
            <h3>{group.name}{group.required ? " · obrigatório" : ""}</h3>
            {group.options.map((option) => (
              <label className="choice" key={option.id}>
                <span>{option.name}{option.priceCents ? ` · ${formatBRL(option.priceCents)}` : ""}</span>
                <input
                  type={group.maxSelect === 1 ? "radio" : "checkbox"}
                  name={`g-${group.id}`}
                  checked={(picked[group.id] ?? []).includes(option.id)}
                  onChange={() => toggle(group.id, option.id, group.maxSelect)}
                />
              </label>
            ))}
          </div>
        ))}
        <label className="field">
          <span>Alguma observação?</span>
          <textarea value={observation} maxLength={180} placeholder="Ex.: sem cebola, caprichar no molho" onChange={(e) => setObservation(e.target.value)} />
        </label>
        <div className="qty">
          <button type="button" onClick={() => setQty((value) => Math.max(1, value - 1))}>−</button>
          <strong>{qty}</strong>
          <button type="button" onClick={() => setQty((value) => Math.min(20, value + 1))}>+</button>
        </div>
        {error && <p className="error">{error}</p>}
        <button className="primary" style={{ marginTop: 14 }} onClick={add}>Adicionar · {formatBRL(unit * qty)}</button>
      </div>
    </>
  );
}

function CartSheet({
  slug, store, cart, checkout, onCheckout, onBack, onClose, onChange, onOrdered,
}: {
  slug: string;
  store: StoreSettings;
  cart: CartLine[];
  checkout: boolean;
  onCheckout: () => void;
  onBack: () => void;
  onClose: () => void;
  onChange: (cart: CartLine[]) => void;
  onOrdered: (token: string) => void;
}) {
  const subtotal = cart.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0);
  return (
    <>
      <button className="sheet-backdrop" aria-label="Fechar sacola" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Sacola">
        {!checkout ? (
          <>
            <h2>Sua sacola</h2>
            {cart.length === 0 && <p className="muted">A sacola está vazia.</p>}
            {cart.map((line) => (
              <div className="line" key={line.key}>
                <div>
                  <strong>{line.quantity}x {line.name}</strong>
                  <div className="muted">{line.options.map((option) => option.name).join(", ")}</div>
                  {line.observation && <div className="muted">Obs.: {line.observation}</div>}
                  <button className="ghost" style={{ marginTop: 6 }} onClick={() => onChange(cart.filter((entry) => entry.key !== line.key))}>Remover</button>
                </div>
                <strong>{formatBRL(line.unitPriceCents * line.quantity)}</strong>
              </div>
            ))}
            <div className="summary">
              <div><span>Subtotal</span><strong>{formatBRL(subtotal)}</strong></div>
            </div>
            {subtotal < store.minOrderCents && (
              <p className="error">Faltam {formatBRL(store.minOrderCents - subtotal)} para o pedido mínimo.</p>
            )}
            <button className="primary" style={{ marginTop: 12 }} disabled={cart.length === 0 || subtotal < store.minOrderCents || !store.openNow} onClick={onCheckout}>
              Continuar
            </button>
          </>
        ) : (
          <CheckoutForm slug={slug} store={store} cart={cart} subtotal={subtotal} onBack={onBack} onOrdered={onOrdered} />
        )}
      </div>
    </>
  );
}

function CheckoutForm({
  slug, store, cart, subtotal, onBack, onOrdered,
}: {
  slug: string;
  store: StoreSettings;
  cart: CartLine[];
  subtotal: number;
  onBack: () => void;
  onOrdered: (token: string) => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [fulfillment, setFulfillment] = useState<"delivery" | "pickup">("delivery");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [complement, setComplement] = useState("");
  const [reference, setReference] = useState("");
  const [payment, setPayment] = useState<"pix" | "dinheiro" | "cartao" | "">("");
  const [needsChange, setNeedsChange] = useState<boolean | null>(null);
  const [changeFor, setChangeFor] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const fee = fulfillment === "delivery" ? store.deliveryFeeCents : 0;
  const total = subtotal + fee;

  async function submit() {
    setError("");
    setSending(true);
    try {
      const res = await csrfFetch(`/api/loja/${slug}/orders`, {
        method: "POST",
        body: JSON.stringify({
          customerName: name,
          customerPhone: phone,
          fulfillment,
          street, number, neighborhood, complement, reference,
          paymentMethod: payment,
          needsChange: payment === "dinheiro" ? needsChange : undefined,
          changeFor,
          notes,
          items: cart.map((line) => ({
            itemId: line.itemId,
            quantity: line.quantity,
            optionIds: line.options.map((option) => option.id),
            observation: line.observation,
          })),
        }),
      });
      const payload = await res.json() as { token?: string; error?: string };
      if (!res.ok || !payload.token) throw new Error(payload.error || "Não foi possível enviar o pedido.");
      onOrdered(payload.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar o pedido.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button className="ghost" onClick={onBack}>Voltar à sacola</button>
      <h2>Finalizar pedido</h2>
      <label className="field"><span>Seu nome</span><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
      <label className="field"><span>WhatsApp com DDD</span><input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="(74) 99999-0000" /></label>
      <div className="choice-row">
        <button type="button" className={fulfillment === "delivery" ? "active" : ""} onClick={() => setFulfillment("delivery")}>Entrega</button>
        <button type="button" className={fulfillment === "pickup" ? "active" : ""} onClick={() => setFulfillment("pickup")}>Retirada</button>
      </div>
      {fulfillment === "delivery" && (
        <>
          <label className="field"><span>Rua</span><input value={street} onChange={(e) => setStreet(e.target.value)} /></label>
          <label className="field"><span>Número</span><input value={number} onChange={(e) => setNumber(e.target.value)} /></label>
          <label className="field"><span>Bairro</span><input value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} /></label>
          <label className="field"><span>Complemento</span><input value={complement} onChange={(e) => setComplement(e.target.value)} placeholder="Apto, casa dos fundos…" /></label>
          <label className="field"><span>Ponto de referência</span><input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Perto da praça, portão azul…" /></label>
        </>
      )}
      <div className="field"><span>Forma de pagamento</span></div>
      <div className="pay">
        <button type="button" className={payment === "pix" ? "active" : ""} onClick={() => setPayment("pix")}>Pix</button>
        <button type="button" className={payment === "dinheiro" ? "active" : ""} onClick={() => setPayment("dinheiro")}>Dinheiro</button>
        <button type="button" className={payment === "cartao" ? "active" : ""} onClick={() => setPayment("cartao")}>Cartão na entrega</button>
      </div>
      {payment === "pix" && store.pixKey && <p className="muted">Chave Pix da loja: {store.pixKey}</p>}
      {payment === "dinheiro" && (
        <>
          <div className="choice-row">
            <button type="button" className={needsChange === false ? "active" : ""} onClick={() => setNeedsChange(false)}>Não preciso de troco</button>
            <button type="button" className={needsChange === true ? "active" : ""} onClick={() => setNeedsChange(true)}>Preciso de troco</button>
          </div>
          {needsChange && (
            <label className="field"><span>Troco para quanto?</span><input value={changeFor} onChange={(e) => setChangeFor(e.target.value)} inputMode="decimal" placeholder="Ex.: 50,00" /></label>
          )}
        </>
      )}
      <label className="field"><span>Observação do pedido</span><textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Se quiser, deixe um recado para a cozinha" /></label>
      <div className="summary">
        <div><span>Subtotal</span><strong>{formatBRL(subtotal)}</strong></div>
        <div><span>Taxa de entrega</span><strong>{formatBRL(fee)}</strong></div>
        <div><span>Total</span><strong>{formatBRL(total)}</strong></div>
      </div>
      {error && <p className="error">{error}</p>}
      <button className="primary" style={{ marginTop: 12 }} disabled={sending} onClick={submit}>
        {sending ? "Enviando…" : "Enviar pedido"}
      </button>
    </>
  );
}

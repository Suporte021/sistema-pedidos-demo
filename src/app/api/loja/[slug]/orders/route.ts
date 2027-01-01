import { csrfOk, sameOriginWrite } from "@/lib/csrf";
import { placeOrder } from "@/lib/orders";
import { notifyStore } from "@/lib/push";
import { getStoreBySlug } from "@/lib/store";

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  if (!sameOriginWrite(request) || !csrfOk(request)) {
    return Response.json({ error: "Pedido recusado." }, { status: 403 });
  }
  const { slug } = await context.params;
  const store = await getStoreBySlug(slug);
  if (!store || store.kind !== "delivery") return Response.json({ error: "Loja não encontrada." }, { status: 404 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Não foi possível ler o pedido." }, { status: 400 });
  }
  try {
    const created = await placeOrder(store, body as Parameters<typeof placeOrder>[1]);
    notifyStore(store.id, `Novo pedido #${created.number}`, `${store.name} recebeu um pedido.`, `/loja/${store.slug}/admin`).catch(() => undefined);
    return Response.json(created, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível enviar o pedido.";
    return Response.json({ error: message }, { status: 400 });
  }
}

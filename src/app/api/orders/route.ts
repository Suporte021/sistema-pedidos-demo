import { csrfOk, sameOriginWrite } from "@/lib/csrf";
import { placeOrder } from "@/lib/orders";
import { notifyStore } from "@/lib/push";
import { getStoreBySlug } from "@/lib/store";

export async function POST(request: Request) {
  if (!sameOriginWrite(request) || !csrfOk(request)) {
    return Response.json({ error: "Pedido recusado." }, { status: 403 });
  }
  const store = await getStoreBySlug("sabor-da-chapada");
  if (!store) return Response.json({ error: "Loja não encontrada." }, { status: 404 });
  try {
    const created = await placeOrder(store, (await request.json()) as Parameters<typeof placeOrder>[1]);
    notifyStore(store.id, `Novo pedido #${created.number}`, `${store.name} recebeu um pedido.`, `/loja/${store.slug}/admin`).catch(() => undefined);
    return Response.json(created, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível enviar o pedido.";
    return Response.json({ error: message }, { status: 400 });
  }
}

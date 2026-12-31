import { placeOrder } from "@/lib/orders";
import { notifyNewOrder } from "@/lib/push";
import { sameOriginWrite } from "@/lib/auth";
import { getSettings } from "@/lib/store";

export async function POST(request: Request) {
  if (!sameOriginWrite(request)) {
    return Response.json({ error: "Pedido recusado." }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Não foi possível ler o pedido." }, { status: 400 });
  }
  try {
    const created = await placeOrder(body as Parameters<typeof placeOrder>[0]);
    const store = await getSettings();
    notifyNewOrder(`Novo pedido #${created.number}`, `${store.name} recebeu um pedido.`).catch(() => undefined);
    return Response.json(created, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível enviar o pedido.";
    return Response.json({ error: message }, { status: 400 });
  }
}

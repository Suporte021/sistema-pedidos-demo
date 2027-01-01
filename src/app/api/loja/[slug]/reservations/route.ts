import { createReservation } from "@/lib/bookings";
import { csrfOk, sameOriginWrite } from "@/lib/csrf";
import { notifyStore } from "@/lib/push";
import { getStoreBySlug } from "@/lib/store";

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  if (!sameOriginWrite(request) || !csrfOk(request)) {
    return Response.json({ error: "Pedido recusado." }, { status: 403 });
  }
  const { slug } = await context.params;
  const store = await getStoreBySlug(slug);
  if (!store || store.kind !== "reservations") return Response.json({ error: "Pousada não encontrada." }, { status: 404 });
  try {
    const created = await createReservation(store, (await request.json()) as Record<string, unknown>);
    notifyStore(store.id, "Nova reserva", `${store.name} recebeu um pedido de reserva.`, `/loja/${store.slug}/admin`).catch(() => undefined);
    return Response.json(created, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível enviar a reserva.";
    return Response.json({ error: message }, { status: 400 });
  }
}

import { getAppointment, getReservation } from "@/lib/bookings";
import { getPublicOrder } from "@/lib/orders";
import { getStoreBySlug } from "@/lib/store";

export async function GET(_request: Request, context: { params: Promise<{ slug: string; token: string }> }) {
  const { slug, token } = await context.params;
  const store = await getStoreBySlug(slug);
  if (!store) return Response.json({ error: "Loja não encontrada." }, { status: 404 });
  if (store.kind === "delivery") {
    const order = await getPublicOrder(token, slug);
    if (!order) return Response.json({ error: "Pedido não encontrado." }, { status: 404 });
    return Response.json({ kind: "delivery", ...order }, { headers: { "cache-control": "no-store" } });
  }
  if (store.kind === "reservations") {
    const reservation = await getReservation(token, slug);
    if (!reservation) return Response.json({ error: "Reserva não encontrada." }, { status: 404 });
    return Response.json({ kind: "reservations", ...reservation }, { headers: { "cache-control": "no-store" } });
  }
  const appointment = await getAppointment(token, slug);
  if (!appointment) return Response.json({ error: "Agendamento não encontrado." }, { status: 404 });
  return Response.json({ kind: "appointments", ...appointment }, { headers: { "cache-control": "no-store" } });
}

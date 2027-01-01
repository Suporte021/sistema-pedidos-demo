import { availableSlots, createAppointment } from "@/lib/bookings";
import { csrfOk, sameOriginWrite } from "@/lib/csrf";
import { notifyStore } from "@/lib/push";
import { getStoreBySlug } from "@/lib/store";

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const store = await getStoreBySlug(slug);
  if (!store || store.kind !== "appointments") return Response.json({ error: "Loja não encontrada." }, { status: 404 });
  const url = new URL(request.url);
  try {
    const slots = await availableSlots(
      store,
      url.searchParams.get("date") ?? "",
      Number(url.searchParams.get("serviceId")),
      url.searchParams.get("professionalId") ? Number(url.searchParams.get("professionalId")) : null,
    );
    return Response.json({ slots }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível ver os horários.";
    return Response.json({ error: message }, { status: 400 });
  }
}

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  if (!sameOriginWrite(request) || !csrfOk(request)) {
    return Response.json({ error: "Pedido recusado." }, { status: 403 });
  }
  const { slug } = await context.params;
  const store = await getStoreBySlug(slug);
  if (!store || store.kind !== "appointments") return Response.json({ error: "Loja não encontrada." }, { status: 404 });
  try {
    const created = await createAppointment(store, (await request.json()) as Record<string, unknown>);
    notifyStore(store.id, "Novo agendamento", `${store.name} recebeu um pedido de horário.`, `/loja/${store.slug}/admin`).catch(() => undefined);
    return Response.json(created, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível agendar.";
    return Response.json({ error: message }, { status: 400 });
  }
}

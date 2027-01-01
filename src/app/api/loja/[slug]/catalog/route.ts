import { listProfessionals, listRooms, listServices } from "@/lib/bookings";
import { getMenu, getStoreBySlug } from "@/lib/store";

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const store = await getStoreBySlug(slug);
  if (!store) return Response.json({ error: "Loja não encontrada." }, { status: 404 });
  if (store.kind === "delivery") {
    return Response.json({ store, categories: await getMenu(store.id, false) }, { headers: { "cache-control": "no-store" } });
  }
  if (store.kind === "reservations") {
    return Response.json({ store, rooms: await listRooms(store.id) }, { headers: { "cache-control": "no-store" } });
  }
  return Response.json(
    { store, services: await listServices(store.id), professionals: await listProfessionals(store.id) },
    { headers: { "cache-control": "no-store" } },
  );
}

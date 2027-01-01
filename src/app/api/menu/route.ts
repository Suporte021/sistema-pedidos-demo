import { getMenu, getStoreBySlug } from "@/lib/store";

export async function GET() {
  const store = await getStoreBySlug("sabor-da-chapada");
  if (!store) return Response.json({ error: "Loja não encontrada." }, { status: 404 });
  const categories = await getMenu(store.id, false);
  return Response.json({ store, categories }, { headers: { "cache-control": "no-store" } });
}

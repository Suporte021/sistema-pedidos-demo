import { listStores } from "@/lib/store";

export async function GET() {
  const stores = await listStores();
  return Response.json(
    {
      stores: stores.map((store) => ({
        slug: store.slug,
        name: store.name,
        city: store.city,
        kind: store.kind,
        tagline: store.tagline,
      })),
    },
    { headers: { "cache-control": "no-store" } },
  );
}

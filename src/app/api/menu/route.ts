import { getMenu, getSettings } from "@/lib/store";

export async function GET() {
  const [store, categories] = await Promise.all([getSettings(), getMenu(false)]);
  return Response.json(
    { store, categories },
    { headers: { "cache-control": "no-store" } },
  );
}

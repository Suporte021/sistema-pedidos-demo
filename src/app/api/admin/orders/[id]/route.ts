import { PATCH as storePatch } from "@/app/api/loja/[slug]/admin/orders/[id]/route";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return storePatch(request, { params: Promise.resolve({ slug: "sabor-da-chapada", id }) });
}

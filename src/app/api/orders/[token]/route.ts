import { getPublicOrder } from "@/lib/orders";

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const order = await getPublicOrder(token);
  if (!order) return Response.json({ error: "Pedido não encontrado." }, { status: 404 });
  return Response.json(order, { headers: { "cache-control": "no-store" } });
}

import { GET as storeGet } from "@/app/api/loja/[slug]/admin/orders/route";

export async function GET(request: Request) {
  return storeGet(request, { params: Promise.resolve({ slug: "sabor-da-chapada" }) });
}

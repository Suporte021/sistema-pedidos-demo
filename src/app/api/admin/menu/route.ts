import { GET as storeGet, POST as storePost } from "@/app/api/loja/[slug]/admin/menu/route";

const params = { params: Promise.resolve({ slug: "sabor-da-chapada" }) };

export async function GET(request: Request) {
  return storeGet(request, params);
}

export async function POST(request: Request) {
  return storePost(request, params);
}

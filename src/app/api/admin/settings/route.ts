import { GET as storeGet, PUT as storePut } from "@/app/api/loja/[slug]/admin/settings/route";

const params = { params: Promise.resolve({ slug: "sabor-da-chapada" }) };

export async function GET(request: Request) {
  return storeGet(request, params);
}

export async function PUT(request: Request) {
  return storePut(request, params);
}

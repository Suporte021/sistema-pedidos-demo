import { POST as storePost } from "@/app/api/loja/[slug]/admin/upload/route";

export async function POST(request: Request) {
  return storePost(request, { params: Promise.resolve({ slug: "sabor-da-chapada" }) });
}

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getStoreBySlug } from "@/lib/store";

const NOT_FOUND_HTML = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Loja não encontrada</title>
  </head>
  <body>
    <main>
      <p>Loja não encontrada.</p>
      <p><a href="/">Voltar às lojas</a></p>
    </main>
  </body>
</html>`;

export async function proxy(request: NextRequest) {
  const match = request.nextUrl.pathname.match(/^\/loja\/([^/]+)(?:\/.*)?$/);
  if (!match) return NextResponse.next();
  const slug = decodeURIComponent(match[1]);
  const store = await getStoreBySlug(slug);
  if (!store) {
    return new NextResponse(NOT_FOUND_HTML, {
      status: 404,
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/loja/:slug", "/loja/:slug/:path*"],
};

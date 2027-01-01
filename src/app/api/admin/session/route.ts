import { localDemoLogin, requestSession, superAdminPassword } from "@/lib/auth";

export async function GET(request: Request) {
  const session = await requestSession(request);
  const url = new URL(request.url);
  const slug = url.searchParams.get("slug");
  const authenticated = Boolean(
    session && (session.role === "super" || !slug || session.slug === slug),
  );
  return Response.json(
    {
      authenticated,
      role: session?.role ?? null,
      slug: session?.role === "store" ? session.slug : null,
      passwordConfigured: Boolean(superAdminPassword()) || true,
      localDemo: localDemoLogin(),
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}

import { adminPassword, requestIsAdmin } from "@/lib/auth";

export async function GET(request: Request) {
  const localDemo =
    process.env.NODE_ENV !== "production" &&
    (process.env.CURSOR_APP_ID?.trim() ?? "") === "" &&
    (process.env.RENDER?.trim() ?? "") === "" &&
    !(process.env.ADMIN_PASSWORD?.trim());
  return Response.json(
    {
      authenticated: await requestIsAdmin(request),
      passwordConfigured: Boolean(adminPassword()),
      localDemo,
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}

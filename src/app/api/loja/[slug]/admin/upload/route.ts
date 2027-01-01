import { guardFailed, requireStoreAdmin } from "@/lib/admin-guard";
import { sql } from "@/lib/db";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const auth = await requireStoreAdmin(request, slug, true);
  if (guardFailed(auth)) return auth;
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Envie uma foto." }, { status: 400 });
  if (!ALLOWED.has(file.type)) return Response.json({ error: "Use JPG, PNG ou WebP." }, { status: 400 });
  if (file.size > 2_000_000) return Response.json({ error: "A foto deve ter até 2 MB." }, { status: 400 });
  const bytes = Buffer.from(await file.arrayBuffer());
  const rows = await sql<{ id: number }>(
    "insert into media (store_id, mime, bytes) values ($1, $2, $3) returning id",
    [auth.storeId, file.type, bytes],
  );
  return Response.json({ url: `/api/media/${rows[0].id}` }, { status: 201 });
}

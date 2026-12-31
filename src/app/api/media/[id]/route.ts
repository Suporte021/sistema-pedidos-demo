import { sql } from "@/lib/db";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const mediaId = Number(id);
  if (!Number.isInteger(mediaId) || mediaId <= 0) {
    return new Response("Não encontrado", { status: 404 });
  }
  const rows = await sql<{ mime: string; bytes: Buffer | Uint8Array }>(
    "select mime, bytes from media where id = $1",
    [mediaId],
  );
  const row = rows[0];
  if (!row) return new Response("Não encontrado", { status: 404 });
  const bytes = Buffer.from(row.bytes);
  return new Response(bytes, {
    headers: {
      "content-type": row.mime,
      "cache-control": "public, max-age=86400",
    },
  });
}

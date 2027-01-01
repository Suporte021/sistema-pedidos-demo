import { requireSuperAdmin } from "@/lib/admin-guard";
import { sql } from "@/lib/db";
import { hashPassword, randomPassword } from "@/lib/passwords";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireSuperAdmin(request, true);
  if (denied) return denied;
  const id = Number((await context.params).id);
  const body = (await request.json()) as { active?: boolean; resetPassword?: boolean };
  if (body.resetPassword) {
    const password = randomPassword();
    await sql("update stores set admin_password_hash = $2, updated_at = now() where id = $1", [id, hashPassword(password)]);
    return Response.json({ ok: true, password });
  }
  if (typeof body.active === "boolean") {
    await sql("update stores set active = $2, updated_at = now() where id = $1", [id, body.active]);
  }
  return Response.json({ ok: true });
}

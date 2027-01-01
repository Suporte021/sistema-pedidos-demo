import { sql } from "./db";

const WINDOW_MINUTES = 15;
const MAX_ATTEMPTS = 8;

export async function tooManyLogins(bucket: string): Promise<boolean> {
  const rows = await sql<{ count: string }>(
    `select count(*)::text as count from login_attempts
     where bucket = $1 and attempted_at > now() - interval '15 minutes'`,
    [bucket],
  );
  return Number(rows[0]?.count ?? 0) >= MAX_ATTEMPTS;
}

export async function recordLoginAttempt(bucket: string): Promise<void> {
  await sql("insert into login_attempts (bucket) values ($1)", [bucket.slice(0, 180)]);
  await sql("delete from login_attempts where attempted_at < now() - interval '2 days'");
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const first = forwarded.split(",")[0]?.trim();
  return first || request.headers.get("x-real-ip") || "local";
}

export { WINDOW_MINUTES, MAX_ATTEMPTS };

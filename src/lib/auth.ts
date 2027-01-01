import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "./db";
import { verifyPassword } from "./passwords";

const COOKIE = "plataforma_admin";
const MAX_AGE = 60 * 60 * 24 * 14;

export type Session =
  | { role: "super"; exp: number }
  | { role: "store"; storeId: number; slug: string; exp: number };

function published(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") !== "" || (process.env.RENDER?.trim() ?? "") !== "";
}

export function superAdminUser(): string {
  return process.env.SUPER_ADMIN_USER?.trim() || "admin";
}

export function superAdminPassword(): string | null {
  const fromEnv = process.env.SUPER_ADMIN_PASSWORD?.trim() || process.env.ADMIN_PASSWORD?.trim() || "";
  if (fromEnv) return fromEnv;
  if (process.env.NODE_ENV !== "production" && !published()) return "sabor-local";
  return null;
}

export function localDemoLogin(): boolean {
  return process.env.NODE_ENV !== "production" && !published() && !(process.env.ADMIN_PASSWORD?.trim()) && !(process.env.SUPER_ADMIN_PASSWORD?.trim());
}

async function sessionSecret(): Promise<string> {
  const fromEnv = process.env.SESSION_SECRET?.trim() ?? "";
  if (fromEnv) return fromEnv;
  const rows = await sql<{ value: string }>("select value from app_kv where key = $1", ["session_secret"]);
  if (rows[0]?.value) return rows[0].value;
  const value = randomBytes(32).toString("hex");
  await sql(
    `insert into app_kv (key, value) values ($1, $2)
     on conflict (key) do nothing`,
    ["session_secret", value],
  );
  const again = await sql<{ value: string }>("select value from app_kv where key = $1", ["session_secret"]);
  return again[0]?.value ?? value;
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export async function createSessionCookie(
  session: { role: "super" } | { role: "store"; storeId: number; slug: string },
): Promise<string> {
  const secret = await sessionSecret();
  const exp = Date.now() + MAX_AGE * 1000;
  const payload = session.role === "super"
    ? `super.${exp}`
    : `store.${session.storeId}.${session.slug}.${exp}`;
  return `${payload}.${sign(payload, secret)}`;
}

export async function readSession(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  const lastDot = token.lastIndexOf(".");
  if (lastDot <= 0) return null;
  const payload = token.slice(0, lastDot);
  const mac = token.slice(lastDot + 1);
  const secret = await sessionSecret();
  const expected = sign(payload, secret);
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const parts = payload.split(".");
  if (parts[0] === "super" && parts.length === 2) {
    const exp = Number(parts[1]);
    if (!Number.isFinite(exp) || exp < Date.now()) return null;
    return { role: "super", exp };
  }
  if (parts[0] === "store" && parts.length === 4) {
    const storeId = Number(parts[1]);
    const slug = parts[2];
    const exp = Number(parts[3]);
    if (!Number.isInteger(storeId) || !slug || !Number.isFinite(exp) || exp < Date.now()) return null;
    return { role: "store", storeId, slug, exp };
  }
  return null;
}

function cookieFromRequest(request: Request): string | undefined {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(/(?:^|;\s*)plataforma_admin=([^;]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

export async function requestSession(request: Request): Promise<Session | null> {
  return readSession(cookieFromRequest(request));
}

export async function cookieSession(): Promise<Session | null> {
  const store = await cookies();
  return readSession(store.get(COOKIE)?.value);
}

export async function storeLogin(slug: string, user: string, password: string): Promise<{ storeId: number; slug: string } | null> {
  const rows = await sql<{ id: number; slug: string; admin_user: string; admin_password_hash: string; active: boolean }>(
    "select id, slug, admin_user, admin_password_hash, active from stores where slug = $1",
    [slug],
  );
  const store = rows[0];
  if (!store || !store.active || !store.admin_password_hash) return null;
  if (store.admin_user !== user.trim()) return null;
  if (!verifyPassword(password, store.admin_password_hash)) return null;
  return { storeId: store.id, slug: store.slug };
}

export function superLogin(user: string, password: string): boolean {
  const expectedUser = superAdminUser();
  const expectedPass = superAdminPassword();
  if (!expectedPass) return false;
  const userOk = user.trim() === expectedUser;
  const a = Buffer.from(password);
  const b = Buffer.from(expectedPass);
  const passOk = a.length === b.length && timingSafeEqual(a, b);
  if (a.length !== b.length) timingSafeEqual(b, b);
  return userOk && passOk;
}

function secureCookie(): boolean {
  return process.env.NODE_ENV === "production" || published();
}

export function sessionCookieHeader(token: string): string {
  const secure = secureCookie() ? "; Secure" : "";
  return `${COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE}${secure}`;
}

export function clearSessionCookieHeader(): string {
  const secure = secureCookie() ? "; Secure" : "";
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export { COOKIE, MAX_AGE };

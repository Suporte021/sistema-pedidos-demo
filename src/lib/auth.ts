import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "./db";

const COOKIE = "sabor_admin";
const MAX_AGE = 60 * 60 * 24 * 14;

function published(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") !== "" || (process.env.RENDER?.trim() ?? "") !== "";
}

export function adminPassword(): string | null {
  const fromEnv = process.env.ADMIN_PASSWORD?.trim() ?? "";
  if (fromEnv) return fromEnv;
  if (process.env.NODE_ENV !== "production" && !published()) return "sabor-local";
  return null;
}

export function passwordMatches(input: string): boolean {
  const expected = adminPassword();
  if (!expected) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    timingSafeEqual(b, b);
    return false;
  }
  return timingSafeEqual(a, b);
}

async function sessionSecret(): Promise<string> {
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

export async function createSessionCookie(): Promise<string> {
  const secret = await sessionSecret();
  const exp = Date.now() + MAX_AGE * 1000;
  const payload = `ok.${exp}`;
  return `${payload}.${sign(payload, secret)}`;
}

export async function sessionIsValid(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [flag, expRaw, mac] = parts;
  const exp = Number(expRaw);
  if (flag !== "ok" || !Number.isFinite(exp) || exp < Date.now()) return false;
  const secret = await sessionSecret();
  const expected = sign(`${flag}.${expRaw}`, secret);
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function requestIsAdmin(request: Request): Promise<boolean> {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(/(?:^|;\s*)sabor_admin=([^;]+)/);
  const token = match?.[1] ? decodeURIComponent(match[1]) : undefined;
  return sessionIsValid(token);
}

export async function cookieIsAdmin(): Promise<boolean> {
  const store = await cookies();
  return sessionIsValid(store.get(COOKIE)?.value);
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

export function sameOriginWrite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return true;
  if (site) return false;
  const origin = request.headers.get("origin");
  return Boolean(origin);
}

export { COOKIE, MAX_AGE };

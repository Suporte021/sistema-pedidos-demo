import { mkdir, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import pg from "pg";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";

type QueryResult<T> = { rows: T[] };

export type SqlClient = {
  query: <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<QueryResult<T>>;
};

const BOOL_COLUMNS = new Set([
  "is_open",
  "active",
  "available",
  "required",
  "needs_change",
  "paid",
]);

const cache = globalThis as unknown as {
  dbPool?: pg.Pool;
  dbSqlite?: Promise<DatabaseSync>;
  dbReady?: Promise<void>;
  dbSeeded?: Promise<void>;
};

function pgPool(): pg.Pool {
  cache.dbPool ??= new pg.Pool({
    connectionString: databaseUrl,
    max: 5,
    ssl: /render\.com|sslmode=require/i.test(databaseUrl) ? { rejectUnauthorized: false } : undefined,
  });
  return cache.dbPool;
}

async function applySqlFiles(run: (sqlText: string) => Promise<void>, dir: string, done: Set<string>, mark: (name: string) => Promise<void>) {
  const files = (await readdir(dir).catch(() => [])).filter((file) => file.endsWith(".sql")).sort();
  for (const file of files.filter((name) => !done.has(name))) {
    await run(await readFile(path.join(dir, file), "utf8"));
    await mark(file);
  }
}

async function migratePostgres(): Promise<void> {
  const pool = pgPool();
  const client = await pool.connect();
  try {
    await client.query("select pg_advisory_lock(7272741)");
    await client.query(
      "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
    );
    const done = new Set((await client.query<{ name: string }>("select name from schema_migrations")).rows.map((row) => row.name));
    const files = (await readdir("migrations").catch(() => [])).filter((file) => file.endsWith(".sql")).sort();
    for (const file of files.filter((name) => !done.has(name))) {
      await client.query("begin");
      try {
        await client.query(await readFile(path.join("migrations", file), "utf8"));
        await client.query("insert into schema_migrations (name) values ($1)", [file]);
        await client.query("commit");
      } catch (error) {
        await client.query("rollback");
        throw error;
      }
    }
  } finally {
    await client.query("select pg_advisory_unlock(7272741)").catch(() => undefined);
    client.release();
  }
}

function sqlitePath(): string {
  const configured = process.env.SQLITE_PATH?.trim();
  if (configured) return configured;
  return path.join(process.cwd(), "data", "sabor.sqlite");
}

function normalizeRow<T>(row: T): T {
  if (!row || typeof row !== "object") return row;
  const copy = { ...(row as Record<string, unknown>) };
  for (const [key, value] of Object.entries(copy)) {
    if (BOOL_COLUMNS.has(key) && (value === 0 || value === 1)) copy[key] = value === 1;
    if (value instanceof Uint8Array && !(value instanceof Buffer)) copy[key] = Buffer.from(value);
  }
  return copy as T;
}

function bindValue(value: unknown): unknown {
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value instanceof Date) return value.toISOString();
  return value;
}

function rewriteSqlite(text: string, params: unknown[]): { sql: string; params: unknown[] } {
  let sql = text
    .replace(/\(created_at at time zone 'America\/Bahia'\)::date/g, "date(created_at, '-3 hours')")
    .replace(/\(now\(\) at time zone 'America\/Bahia'\)::date/g, "date('now', '-3 hours')")
    .replace(/now\(\) - interval '2 minutes'/g, "datetime('now', '-2 minutes')")
    .replace(/now\(\) - interval '15 minutes'/g, "datetime('now', '-15 minutes')")
    .replace(/now\(\) - interval '2 days'/g, "datetime('now', '-2 days')")
    .replace(/\bnow\(\)/g, "datetime('now')")
    .replace(/\s+for update\b/gi, "");

  const expanded: unknown[] = [];
  sql = sql.replace(/=\s*any\(\$(\d+)::int\[\]\)/gi, (_match, rawIndex: string) => {
    const value = params[Number(rawIndex) - 1];
    const list = Array.isArray(value) ? value : [];
    if (list.length === 0) return "in (null)";
    const placeholders = list.map((item) => {
      expanded.push(bindValue(item));
      return "?";
    });
    return `in (${placeholders.join(", ")})`;
  });

  sql = sql
    .replace(/::jsonb/g, "")
    .replace(/::boolean/g, "")
    .replace(/::int/g, "")
    .replace(/::text/g, "")
    .replace(/::date/g, "");

  const ordered: unknown[] = [...expanded];
  sql = sql.replace(/\$(\d+)/g, (_match, rawIndex: string) => {
    ordered.push(bindValue(params[Number(rawIndex) - 1]));
    return "?";
  });
  return { sql, params: ordered };
}

function sqliteQuery<T>(db: DatabaseSync, text: string, params: unknown[]): T[] {
  const rewritten = rewriteSqlite(text, params);
  const statement = db.prepare(rewritten.sql);
  const returnsRows = /^\s*(select|with)\b/i.test(rewritten.sql) || /\breturning\b/i.test(rewritten.sql);
  if (!returnsRows) {
    statement.run(...(rewritten.params as never[]));
    return [];
  }
  return statement.all(...(rewritten.params as never[])).map((row) => normalizeRow(row as T));
}

async function openSqlite(): Promise<DatabaseSync> {
  const file = sqlitePath();
  await mkdir(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("pragma foreign_keys = on");
  db.exec("pragma journal_mode = wal");
  db.exec("create table if not exists schema_migrations (name text primary key)");
  const done = new Set(
    db
      .prepare("select name from schema_migrations")
      .all()
      .map((row) => String((row as { name: string }).name)),
  );
  await applySqlFiles(
    async (sqlText) => {
      db.exec("begin");
      try {
        db.exec(sqlText);
        db.exec("commit");
      } catch (error) {
        db.exec("rollback");
        throw error;
      }
    },
    path.join("migrations", "sqlite"),
    done,
    async (name) => {
      db.prepare("insert into schema_migrations (name) values (?)").run(name);
    },
  );
  return db;
}

async function sqliteDb(): Promise<DatabaseSync> {
  cache.dbSqlite ??= openSqlite().catch((error: unknown) => {
    cache.dbSqlite = undefined;
    throw error;
  });
  return cache.dbSqlite;
}

async function ensureMigrated(): Promise<void> {
  if (databaseUrl === "") {
    await sqliteDb();
    return;
  }
  cache.dbReady ??= migratePostgres().catch((error: unknown) => {
    cache.dbReady = undefined;
    throw error;
  });
  await cache.dbReady;
}

async function ensureReady(): Promise<void> {
  await ensureMigrated();
  cache.dbSeeded ??= import("./seed").then((mod) => mod.seedPlatform()).catch((error: unknown) => {
    cache.dbSeeded = undefined;
    throw error;
  });
  await cache.dbSeeded;
}

async function runQuery<T>(text: string, params: unknown[]): Promise<T[]> {
  if (databaseUrl !== "") {
    return (await pgPool().query(text, params)).rows as T[];
  }
  return sqliteQuery<T>(await sqliteDb(), text, params);
}

export async function sqlNoSeed<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  await ensureMigrated();
  return runQuery<T>(text, params);
}

export async function sql<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  await ensureReady();
  return runQuery<T>(text, params);
}

export async function withTransaction<T>(fn: (client: SqlClient) => Promise<T>): Promise<T> {
  await ensureReady();
  if (databaseUrl !== "") {
    const client = await pgPool().connect();
    try {
      await client.query("begin");
      const wrapped: SqlClient = {
        query: async (text, params = []) => {
          const result = await client.query(text, params);
          return { rows: result.rows };
        },
      };
      const value = await fn(wrapped);
      await client.query("commit");
      return value;
    } catch (error) {
      await client.query("rollback").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  const db = await sqliteDb();
  db.exec("begin immediate");
  try {
    const wrapped: SqlClient = {
      query: async (text, params = []) => ({ rows: sqliteQuery(db, text, params) }),
    };
    const value = await fn(wrapped);
    db.exec("commit");
    return value;
  } catch (error) {
    db.exec("rollback");
    throw error;
  }
}

import { Pool, type PoolClient } from "pg";
import { SCHEMA } from "./schema";

/** What the domain code needs from Postgres: a pool (pg, or pg-mem in tests). */
export type Db = Pick<Pool, "query" | "connect">;
export type Tx = Pick<PoolClient, "query">;

let pool: Pool | undefined;

/** The app's pool, created on first use from DATABASE_URL. */
export function getDb(): Db {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL não definida (veja .env.example)");
    pool = new Pool({ connectionString });
  }
  return pool;
}

export async function migrate(db: Db): Promise<void> {
  await db.query(SCHEMA);
}

/** Run `fn` in one transaction: all of it commits, or none of it. */
export async function tx<T>(db: Db, fn: (q: Tx) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export const newId = (prefix: string) => `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;

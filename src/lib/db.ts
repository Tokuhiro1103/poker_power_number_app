import { neon } from "@neondatabase/serverless";
import { Pool } from "pg";

export type Stmt = [text: string, params?: unknown[]];
type Row = Record<string, unknown>;

type Db = {
  query: <T = Row>(text: string, params?: unknown[]) => Promise<T[]>;
  transaction: (stmts: Stmt[]) => Promise<void>;
};

let db: Db | undefined;

/** Neon in production (HTTP driver), plain Postgres (Docker) locally. */
export function getDb(): Db {
  if (db) return db;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");

  if (new URL(url).hostname.endsWith("neon.tech")) {
    const n = neon(url);
    db = {
      query: async <T = Row>(text: string, params: unknown[] = []) =>
        (await n.query(text, params)) as unknown as T[],
      transaction: async (stmts) => {
        await n.transaction(stmts.map(([t, p]) => n.query(t, p ?? [])));
      },
    };
  } else {
    const pool = new Pool({ connectionString: url });
    db = {
      query: async <T = Row>(text: string, params: unknown[] = []) =>
        (await pool.query(text, params)).rows as T[],
      transaction: async (stmts) => {
        const c = await pool.connect();
        try {
          await c.query("begin");
          for (const [t, p] of stmts) await c.query(t, p ?? []);
          await c.query("commit");
        } catch (e) {
          await c.query("rollback");
          throw e;
        } finally {
          c.release();
        }
      },
    };
  }
  return db;
}

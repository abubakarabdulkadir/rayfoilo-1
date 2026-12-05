import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import * as schema from "./schema.ts";

export type Db = NodePgDatabase<typeof schema>;
export type Database = { db: Db; close: () => Promise<void> };

const MIGRATIONS = fileURLToPath(new URL("../../drizzle", import.meta.url));

/**
 * postgres://…  → node-postgres pool (production).
 * "memory"      → in-memory PGlite (tests).
 * unset / path  → embedded PGlite on disk (local dev without installing Postgres).
 * Migrations run on open, so a fresh database is ready to use.
 */
export async function openDatabase(url?: string): Promise<Database> {
  if (url?.startsWith("postgres")) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: url, max: 10 });
    const db = drizzlePg(pool, { schema });
    await migratePg(db, { migrationsFolder: MIGRATIONS });
    return { db, close: () => pool.end() };
  }

  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  let dir: string | undefined;
  if (url !== "memory") {
    dir = url || "./data/pglite";
    mkdirSync(dir, { recursive: true });
  }
  const client = new PGlite(dir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS });
  // Same query builder API; the drivers differ only in their result types.
  return { db: db as unknown as Db, close: () => client.close() };
}

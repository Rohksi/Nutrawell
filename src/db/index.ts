import "server-only";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { DDL } from "./ddl";
import { seedIfEmpty } from "./seed";
import { connectionOptions, findDatabaseUrl } from "./url";

export type DB = ReturnType<typeof drizzlePostgres<typeof schema>>;

type Holder = { db?: Promise<DB> };
const g = globalThis as unknown as { __nutrawellDb?: Holder };
const holder: Holder = g.__nutrawellDb ?? (g.__nutrawellDb = {});

async function connect(): Promise<DB> {
  const found = findDatabaseUrl();
  let db: DB;
  let exec: (sql: string) => Promise<unknown>;

  if (found) {
    // Production: Neon / any Postgres. prepare:false keeps it compatible with poolers.
    const { url, ssl } = connectionOptions(found.value);
    const client = postgres(url, { prepare: false, max: 5, ssl, connect_timeout: 15 });
    db = drizzlePostgres(client, { schema });
    exec = (sql) => client.unsafe(sql);
  } else if (process.env.VERCEL) {
    throw new Error("No database connection string found. In Vercel, add a Postgres database (Storage → Neon), connect it to this project, then redeploy.");
  } else {
    // Local development: embedded Postgres (PGlite) persisted in ./.data
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle: drizzlePglite } = await import("drizzle-orm/pglite");
    const { mkdirSync } = await import("fs");
    mkdirSync("./.data", { recursive: true });
    const client = new PGlite("./.data/pglite");
    await client.waitReady;
    db = drizzlePglite(client, { schema }) as unknown as DB;
    exec = (sql) => client.exec(sql);
  }

  for (const stmt of DDL) await exec(stmt);
  try {
    await seedIfEmpty(db);
  } catch (err) {
    // Two cold starts can race to seed an empty database; the loser hits a unique
    // constraint and simply uses the data the winner wrote.
    console.warn("Seeding skipped:", (err as Error).message);
  }
  return db;
}

export function getDb(): Promise<DB> {
  if (!holder.db) {
    holder.db = connect().catch((err) => {
      holder.db = undefined; // let the next request retry
      throw err;
    });
  }
  return holder.db;
}

export { schema };

// Works out which Postgres to use and how to connect to it.

const PREFERRED = ["DATABASE_URL", "POSTGRES_URL", "POSTGRES_PRISMA_URL", "NEON_DATABASE_URL"];

/**
 * Vercel's Neon integration names the variable DATABASE_URL by default, but a custom
 * prefix (e.g. STORAGE_DATABASE_URL) or the older POSTGRES_URL is common too.
 * Prefer the pooled connection string when there is a choice.
 */
export function findDatabaseUrl(env: NodeJS.ProcessEnv = process.env): { name: string; value: string } | null {
  for (const name of PREFERRED) {
    const value = env[name];
    if (value) return { name, value };
  }
  const candidates = Object.entries(env)
    .filter(([k, v]) => !!v && /^postgres(ql)?:\/\//.test(v) && !/UNPOOLED|NON_POOLING|DIRECT/i.test(k))
    .sort(([a], [b]) => Number(/DATABASE_URL$|POSTGRES_URL$/.test(b)) - Number(/DATABASE_URL$|POSTGRES_URL$/.test(a)));
  return candidates.length ? { name: candidates[0][0], value: candidates[0][1]! } : null;
}

/**
 * postgres.js sends any unknown query parameter to the server as a startup setting.
 * Neon connection strings include `channel_binding=require`, which Postgres rejects
 * ("unrecognized configuration parameter"), so strip the query string and set SSL ourselves.
 */
export function connectionOptions(raw: string): { url: string; ssl: false | "require" } {
  const u = new URL(raw);
  const sslmode = u.searchParams.get("sslmode");
  const local = ["localhost", "127.0.0.1", "::1"].includes(u.hostname);
  u.search = "";
  const ssl = sslmode === "disable" || (local && !sslmode) ? false : "require";
  return { url: u.toString(), ssl };
}

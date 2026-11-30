import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { databaseLikeVariableNames, findDatabaseUrl } from "@/db/url";

export const dynamic = "force-dynamic";

// Open /api/health after deploying: it says whether the database is reachable and, if not, why.
export async function GET() {
  const found = findDatabaseUrl();
  const database = found
    ? { variable: found.name }
    : { variable: null, mode: process.env.VERCEL ? "missing" : "embedded (local)", vercelEnvironment: process.env.VERCEL_ENV ?? null, databaseLikeVariables: databaseLikeVariableNames() };
  try {
    const db = await getDb();
    const [{ users }] = await db.select({ users: sql<number>`count(*)::int` }).from(t.users);
    return NextResponse.json({ ok: true, database, users: Number(users), demoMode: (process.env.DEMO_MODE ?? "true") !== "false" });
  } catch (err) {
    const message = (err as Error).message.replace(/postgres(ql)?:\/\/[^\s]+/g, "postgres://***");
    return NextResponse.json({ ok: false, database, error: message }, { status: 500 });
  }
}


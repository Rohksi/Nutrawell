import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";

const COOKIE = "nw_session";

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s && process.env.NODE_ENV === "production" && process.env.DEMO_MODE === "false") {
    throw new Error("SESSION_SECRET must be set in production");
  }
  return new TextEncoder().encode(s || "nutrawell-dev-secret-change-me");
}

export type User = typeof t.users.$inferSelect;

export async function createSession(userId: number) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function getUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const db = await getDb();
    const [u] = await db.select().from(t.users).where(eq(t.users.id, Number(payload.uid)));
    return u ?? null;
  } catch {
    return null;
  }
}

export async function requireUser(role?: User["role"] | User["role"][], next = "/"): Promise<User> {
  const u = await getUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  const roles = role ? (Array.isArray(role) ? role : [role]) : null;
  if (roles && !roles.includes(u.role) && u.role !== "admin") redirect(homeFor(u));
  return u;
}

export function homeFor(u: Pick<User, "role">): string {
  return u.role === "pro" ? "/pro" : u.role === "brand" ? "/brand" : u.role === "admin" ? "/admin" : "/me";
}

export async function getPro(userId: number) {
  const db = await getDb();
  const [p] = await db.select().from(t.professionals).where(eq(t.professionals.userId, userId));
  return p ?? null;
}

export async function getBrand(userId: number) {
  const db = await getDb();
  const [b] = await db.select().from(t.brands).where(eq(t.brands.userId, userId));
  return b ?? null;
}

import "server-only";
import { eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import type { User } from "./auth";

/** Returns the booking if this user is its client, its professional, or an admin. */
export async function bookingFor(user: User, bookingId: number) {
  const db = await getDb();
  const [row] = await db
    .select({ b: t.bookings, pro: t.professionals })
    .from(t.bookings)
    .innerJoin(t.professionals, eq(t.bookings.proId, t.professionals.id))
    .where(eq(t.bookings.id, bookingId));
  if (!row) return null;
  const ok = user.role === "admin" || row.b.clientId === user.id || row.pro.userId === user.id;
  return ok ? row : null;
}

/** A professional may see a client's record once the client has booked them. */
export async function proCanSeeClient(proId: number, clientId: number) {
  const db = await getDb();
  const rows = await db.select({ id: t.bookings.id, status: t.bookings.status, proId: t.bookings.proId }).from(t.bookings).where(eq(t.bookings.clientId, clientId));
  return rows.some((r) => r.proId === proId && r.status !== "pending_payment" && r.status !== "cancelled");
}

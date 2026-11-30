import "server-only";
import { and, eq, gt, inArray, ne, sql } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { FEES } from "./util";

export async function clientIdsFor(proId: number) {
  const db = await getDb();
  const rows = await db.selectDistinct({ id: t.bookings.clientId }).from(t.bookings).where(and(eq(t.bookings.proId, proId), ne(t.bookings.status, "pending_payment"), ne(t.bookings.status, "cancelled")));
  return rows.map((r) => r.id);
}

export async function upcomingCount(proId: number) {
  const db = await getDb();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(t.bookings).where(and(eq(t.bookings.proId, proId), eq(t.bookings.status, "confirmed"), gt(t.bookings.startsAt, new Date())));
  return Number(n);
}

/** Every rupee a professional has earned, line by line. */
export async function earningsFor(proId: number) {
  const db = await getDb();
  const consults = await db
    .select({ b: t.bookings, client: t.users.name })
    .from(t.bookings)
    .innerJoin(t.users, eq(t.bookings.clientId, t.users.id))
    .where(and(eq(t.bookings.proId, proId), inArray(t.bookings.status, ["confirmed", "completed"])));
  const products = await db
    .select({ i: t.orderItems, o: t.orders, name: t.products.name })
    .from(t.orderItems)
    .innerJoin(t.orders, eq(t.orderItems.orderId, t.orders.id))
    .innerJoin(t.products, eq(t.orderItems.productId, t.products.id))
    .where(and(eq(t.orderItems.proId, proId), inArray(t.orders.status, ["paid", "shipped", "delivered"])));
  const rewards = await db
    .select({ r: t.referralRewards, name: t.professionals.displayName })
    .from(t.referralRewards)
    .innerJoin(t.professionals, eq(t.referralRewards.refereeProId, t.professionals.id))
    .where(eq(t.referralRewards.referrerProId, proId));

  const lines = [
    ...consults.map(({ b, client }) => ({ at: b.startsAt, kind: "Consultation", detail: `${client || "Client"} · #${b.id}`, amount: b.price - b.platformFee })),
    ...products.map(({ i, o, name }) => ({ at: o.createdAt, kind: "Product commission", detail: `${name} × ${i.qty}`, amount: Math.round(i.price * i.qty * FEES.creatorProductCommission) })),
    ...rewards.filter((r) => r.r.status === "earned").map(({ r, name }) => ({ at: r.createdAt, kind: "Referral reward", detail: `${name} joined`, amount: r.amount })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());
  const sum = (k: string) => lines.filter((l) => l.kind === k).reduce((s, l) => s + l.amount, 0);
  return {
    lines,
    consult: sum("Consultation"),
    product: sum("Product commission"),
    referral: sum("Referral reward"),
    pendingReferrals: rewards.filter((r) => r.r.status === "pending").length,
    total: lines.reduce((s, l) => s + l.amount, 0),
  };
}

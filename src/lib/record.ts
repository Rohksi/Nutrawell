import "server-only";
import { and, asc, desc, eq, gte, inArray } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { todayIST } from "./util";

export async function dailyTotals(userId: number, days: number) {
  const db = await getDb();
  const from = todayIST(-(days - 1));
  const meals = await db.select().from(t.meals).where(and(eq(t.meals.userId, userId), gte(t.meals.day, from)));
  const out: { day: string; kcal: number; protein: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = todayIST(-i);
    const m = meals.filter((x) => x.day === day);
    out.push({ day, kcal: m.reduce((s, x) => s + x.calories, 0), protein: m.reduce((s, x) => s + x.protein, 0) });
  }
  return out;
}

export async function prescriptionsFor(where: { clientId?: number; proId?: number }) {
  const db = await getDb();
  const cond = [];
  if (where.clientId) cond.push(eq(t.prescriptions.clientId, where.clientId));
  if (where.proId) cond.push(eq(t.prescriptions.proId, where.proId));
  const rxs = await db
    .select({ rx: t.prescriptions, proName: t.professionals.displayName })
    .from(t.prescriptions)
    .innerJoin(t.professionals, eq(t.prescriptions.proId, t.professionals.id))
    .where(and(...cond))
    .orderBy(desc(t.prescriptions.createdAt));
  const items = rxs.length ? await db.select().from(t.rxItems).where(inArray(t.rxItems.rxId, rxs.map((r) => r.rx.id))) : [];
  return rxs.map((r) => ({ ...r.rx, proName: r.proName, items: items.filter((i) => i.rxId === r.rx.id) }));
}

export async function healthRecord(userId: number) {
  const db = await getDb();
  const [user] = await db.select().from(t.users).where(eq(t.users.id, userId));
  const weights = await db.select().from(t.weights).where(eq(t.weights.userId, userId)).orderBy(asc(t.weights.day));
  const labs = await db.select().from(t.labResults).where(eq(t.labResults.userId, userId)).orderBy(desc(t.labResults.day));
  const consults = await db
    .select({ b: t.bookings, proName: t.professionals.displayName, proTitle: t.professionals.title })
    .from(t.bookings)
    .innerJoin(t.professionals, eq(t.bookings.proId, t.professionals.id))
    .where(and(eq(t.bookings.clientId, userId), inArray(t.bookings.status, ["confirmed", "completed"])))
    .orderBy(desc(t.bookings.startsAt));
  const rxs = await prescriptionsFor({ clientId: userId });
  const totals = await dailyTotals(userId, 14);
  return { user, weights, labs, consults, rxs, totals };
}

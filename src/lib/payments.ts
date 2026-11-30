import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { and, eq, sql } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { addDays, FEES } from "./util";

export type Purpose = "booking" | "order" | "premium" | "shelf" | "pro_plan";

export function razorpayEnabled() {
  return !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

function rzpAuth() {
  return "Basic " + Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
}

/** Records a payment and, when Razorpay keys exist, opens a Razorpay order for it. */
export async function createPayment(userId: number, purpose: Purpose, refId: number, amount: number) {
  const db = await getDb();
  const [p] = await db.insert(t.payments).values({ userId, purpose, refId, amount, provider: razorpayEnabled() ? "razorpay" : "demo" }).returning();
  if (razorpayEnabled()) {
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: rzpAuth(), "Content-Type": "application/json" },
      body: JSON.stringify({ amount: amount * 100, currency: "INR", receipt: `nw_${p.id}`, notes: { purpose, refId: String(refId) } }),
    });
    if (!res.ok) throw new Error(`Razorpay order failed: ${res.status} ${await res.text()}`);
    const order = (await res.json()) as { id: string };
    await db.update(t.payments).set({ providerOrderId: order.id }).where(eq(t.payments.id, p.id));
  }
  return p.id;
}

export function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string): boolean {
  const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || "").update(`${orderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(signature || "");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Marks a payment paid and applies its effect. Safe to call twice. */
export async function fulfilPayment(paymentId: number, providerPaymentId = "") {
  const db = await getDb();
  const [p] = await db.select().from(t.payments).where(eq(t.payments.id, paymentId));
  if (!p || p.status === "paid") return p;
  await db.update(t.payments).set({ status: "paid", providerPaymentId }).where(eq(t.payments.id, p.id));
  const now = new Date();

  if (p.purpose === "booking") {
    await db.update(t.bookings).set({ status: "confirmed" }).where(and(eq(t.bookings.id, p.refId), eq(t.bookings.status, "pending_payment")));
  } else if (p.purpose === "order") {
    await db.update(t.orders).set({ status: "paid" }).where(eq(t.orders.id, p.refId));
    await db.delete(t.cartItems).where(eq(t.cartItems.userId, p.userId));
  } else if (p.purpose === "premium") {
    const [u] = await db.select().from(t.users).where(eq(t.users.id, p.userId));
    const from = u.premiumUntil && u.premiumUntil > now ? u.premiumUntil : now;
    await db.update(t.users).set({ premiumUntil: addDays(from, FEES.premiumDays) }).where(eq(t.users.id, p.userId));
  } else if (p.purpose === "shelf") {
    const [b] = await db.select().from(t.brands).where(eq(t.brands.id, p.refId));
    const from = b.shelfUntil && b.shelfUntil > now ? b.shelfUntil : now;
    await db.update(t.brands).set({ shelfUntil: addDays(from, FEES.shelfDays) }).where(eq(t.brands.id, p.refId));
  } else if (p.purpose === "pro_plan") {
    const [pro] = await db.select().from(t.professionals).where(eq(t.professionals.id, p.refId));
    const from = pro.planUntil && pro.planUntil > now ? pro.planUntil : now;
    await db.update(t.professionals).set({ plan: "pro", planUntil: addDays(from, 30) }).where(eq(t.professionals.id, p.refId));
  }
  return p;
}

export async function markFailed(paymentId: number) {
  const db = await getDb();
  await db.update(t.payments).set({ status: "failed" }).where(and(eq(t.payments.id, paymentId), eq(t.payments.status, "created")));
}

/** Refunds the paid payment behind a booking or order (Razorpay refund when it was a real payment). */
export async function refund(purpose: "booking" | "order", refId: number) {
  const db = await getDb();
  const [p] = await db.select().from(t.payments).where(and(eq(t.payments.purpose, purpose), eq(t.payments.refId, refId), eq(t.payments.status, "paid")));
  if (p && p.provider === "razorpay" && p.providerPaymentId) {
    const res = await fetch(`https://api.razorpay.com/v1/payments/${p.providerPaymentId}/refund`, {
      method: "POST",
      headers: { Authorization: rzpAuth(), "Content-Type": "application/json" },
      body: JSON.stringify({ amount: p.amount * 100 }),
    });
    if (!res.ok) throw new Error(`Razorpay refund failed: ${res.status} ${await res.text()}`);
  }
  if (p) await db.update(t.payments).set({ status: "refunded" }).where(eq(t.payments.id, p.id));
  if (purpose === "booking") {
    const [b] = await db.update(t.bookings).set({ status: "refunded" }).where(eq(t.bookings.id, refId)).returning();
    if (b) await db.update(t.slots).set({ booked: false }).where(and(eq(t.slots.id, b.slotId), sql`${t.slots.startsAt} > now()`));
  } else {
    await db.update(t.orders).set({ status: "refunded" }).where(eq(t.orders.id, refId));
  }
}

export function afterPaymentPath(p: { purpose: string; refId: number }) {
  switch (p.purpose) {
    case "booking": return `/me/bookings/${p.refId}`;
    case "order": return `/me/orders/${p.refId}`;
    case "premium": return `/me/premium?ok=1`;
    case "shelf": return `/brand?shelf=1`;
    default: return `/pro?plan=1`;
  }
}


"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { refund } from "@/lib/payments";
import { FEES } from "@/lib/util";

const id = (form: FormData, k = "id") => Number(form.get(k));

export async function verifyPro(form: FormData) {
  await requireUser("admin");
  const db = await getDb();
  const [pro] = await db.update(t.professionals).set({ verified: true }).where(eq(t.professionals.id, id(form))).returning();
  if (pro?.referredByProId) {
    const [exists] = await db.select().from(t.referralRewards).where(eq(t.referralRewards.refereeProId, pro.id));
    if (!exists) await db.insert(t.referralRewards).values({ referrerProId: pro.referredByProId, refereeProId: pro.id, amount: FEES.referralReward });
  }
  revalidatePath("/admin/verify");
}

export async function verifyBrand(form: FormData) {
  await requireUser("admin");
  const db = await getDb();
  await db.update(t.brands).set({ verified: true }).where(eq(t.brands.id, id(form)));
  revalidatePath("/admin/verify");
}

export async function approveProduct(form: FormData) {
  await requireUser("admin");
  const db = await getDb();
  await db.update(t.products).set({ approved: true }).where(eq(t.products.id, id(form)));
  revalidatePath("/admin/verify");
}

export async function decideRefund(form: FormData) {
  await requireUser("admin");
  const kind = form.get("kind") === "order" ? "order" : "booking";
  const refId = id(form, "refId");
  const db = await getDb();
  if (form.get("decision") === "approve") {
    await refund(kind, refId);
  } else if (kind === "booking") {
    await db.update(t.bookings).set({ status: "confirmed" }).where(and(eq(t.bookings.id, refId), eq(t.bookings.status, "refund_requested")));
  } else {
    await db.update(t.orders).set({ status: "delivered" }).where(and(eq(t.orders.id, refId), eq(t.orders.status, "refund_requested")));
  }
  revalidatePath("/admin/support");
}

export async function replyTicket(form: FormData) {
  await requireUser("admin");
  const db = await getDb();
  await db.update(t.tickets).set({ reply: String(form.get("reply") ?? "").trim().slice(0, 2000), status: "resolved" }).where(eq(t.tickets.id, id(form)));
  revalidatePath("/admin/support");
}

export async function advanceOrder(form: FormData) {
  await requireUser("admin");
  const db = await getDb();
  const [o] = await db.select().from(t.orders).where(eq(t.orders.id, id(form)));
  const next = o?.status === "paid" ? "shipped" : o?.status === "shipped" ? "delivered" : null;
  if (o && next) await db.update(t.orders).set({ status: next }).where(eq(t.orders.id, o.id));
  revalidatePath("/admin");
}

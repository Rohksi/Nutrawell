"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, gt, inArray } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { getUser, requireUser } from "@/lib/auth";
import { createPayment } from "@/lib/payments";
import { estimateMeal, type MealEstimate } from "@/lib/ai";
import { FEES, isPremium, todayIST } from "@/lib/util";

const num = (v: FormDataEntryValue | null) => Number(v ?? NaN);
const str = (v: FormDataEntryValue | null, max = 500) => String(v ?? "").trim().slice(0, max);
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

// ---------------- cart & orders ----------------

export async function addToCart(form: FormData) {
  const productId = num(form.get("productId"));
  const proIdRaw = num(form.get("proId"));
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/shop/${productId}`)}`);
  const db = await getDb();
  const [p] = await db.select().from(t.products).where(and(eq(t.products.id, productId), eq(t.products.approved, true), eq(t.products.active, true)));
  if (!p) redirect("/shop");
  let proId: number | null = null;
  if (Number.isInteger(proIdRaw)) {
    const [pro] = await db.select().from(t.professionals).where(eq(t.professionals.id, proIdRaw));
    proId = pro?.id ?? null;
  }
  const [existing] = await db.select().from(t.cartItems).where(and(eq(t.cartItems.userId, user.id), eq(t.cartItems.productId, p.id)));
  if (existing) await db.update(t.cartItems).set({ qty: Math.min(existing.qty + 1, 10), proId: existing.proId ?? proId }).where(eq(t.cartItems.id, existing.id));
  else await db.insert(t.cartItems).values({ userId: user.id, productId: p.id, qty: 1, proId });
  redirect("/me/cart");
}

export async function setCartQty(form: FormData) {
  const user = await requireUser(undefined, "/me/cart");
  const id = num(form.get("id"));
  const qty = Math.max(0, Math.min(10, num(form.get("qty")) || 0));
  const db = await getDb();
  if (qty === 0) await db.delete(t.cartItems).where(and(eq(t.cartItems.id, id), eq(t.cartItems.userId, user.id)));
  else await db.update(t.cartItems).set({ qty }).where(and(eq(t.cartItems.id, id), eq(t.cartItems.userId, user.id)));
  revalidatePath("/me/cart");
}

export async function checkout(form: FormData) {
  const user = await requireUser(undefined, "/me/cart");
  const address = str(form.get("address"), 300);
  if (address.length < 10) redirect("/me/cart?error=address");
  const db = await getDb();
  const rows = await db.select({ c: t.cartItems, p: t.products }).from(t.cartItems).innerJoin(t.products, eq(t.cartItems.productId, t.products.id)).where(eq(t.cartItems.userId, user.id));
  if (rows.length === 0) redirect("/me/cart");
  const total = rows.reduce((s, r) => s + r.p.price * r.c.qty, 0);
  const [order] = await db.insert(t.orders).values({ userId: user.id, total, address }).returning();
  await db.insert(t.orderItems).values(rows.map((r) => ({ orderId: order.id, productId: r.p.id, qty: r.c.qty, price: r.p.price, supplierCost: r.p.supplierCost, fulfilment: r.p.fulfilment, proId: r.c.proId })));
  const payId = await createPayment(user.id, "order", order.id, total);
  redirect(`/pay/${payId}`);
}

export async function requestOrderRefund(form: FormData) {
  const user = await requireUser("client");
  const orderId = num(form.get("orderId"));
  const reason = str(form.get("reason")) || "Refund requested";
  const db = await getDb();
  const [o] = await db.update(t.orders).set({ status: "refund_requested" }).where(and(eq(t.orders.id, orderId), eq(t.orders.userId, user.id), inArray(t.orders.status, ["paid", "shipped", "delivered"]))).returning();
  if (o) await db.insert(t.tickets).values({ userId: user.id, kind: "order", refId: o.id, subject: `Refund for order #${o.id}`, body: reason });
  revalidatePath(`/me/orders/${orderId}`);
}

// ---------------- prescriptions ----------------

export async function addPrescriptionToCart(form: FormData) {
  const user = await requireUser("client");
  const rxId = num(form.get("rxId"));
  const db = await getDb();
  const [rx] = await db.select().from(t.prescriptions).where(and(eq(t.prescriptions.id, rxId), eq(t.prescriptions.clientId, user.id)));
  if (!rx) redirect("/me");
  const items = await db.select().from(t.rxItems).where(eq(t.rxItems.rxId, rx.id));
  for (const item of items) {
    const productId = num(form.get(`pick_${item.id}`));
    if (!Number.isInteger(productId)) continue;
    const [opt] = await db.select().from(t.rxOptions).where(and(eq(t.rxOptions.rxItemId, item.id), eq(t.rxOptions.productId, productId)));
    if (!opt) continue;
    const [existing] = await db.select().from(t.cartItems).where(and(eq(t.cartItems.userId, user.id), eq(t.cartItems.productId, productId)));
    if (existing) await db.update(t.cartItems).set({ proId: rx.proId }).where(eq(t.cartItems.id, existing.id));
    else await db.insert(t.cartItems).values({ userId: user.id, productId, qty: 1, proId: rx.proId });
  }
  redirect("/me/cart");
}

// ---------------- bookings ----------------

export async function createBooking(form: FormData) {
  const handle = str(form.get("handle"), 40);
  const user = await requireUser(undefined, `/book/${handle}`);
  if (user.role !== "client") redirect(`/book/${handle}?error=role`);
  const slotId = num(form.get("slotId"));
  const mode = form.get("mode") === "call" ? "call" : "chat";
  const intake = [
    `Goal: ${str(form.get("goal"), 200) || "-"}`,
    `Diet: ${str(form.get("diet"), 60) || "-"}`,
    `Conditions / medicines: ${str(form.get("conditions"), 300) || "-"}`,
    `Latest labs: ${str(form.get("labs"), 300) || "-"}`,
  ].join("\n");
  const db = await getDb();
  const [pro] = await db.select().from(t.professionals).where(and(eq(t.professionals.handle, handle), eq(t.professionals.verified, true)));
  if (!pro) redirect("/experts");
  // Claim the slot atomically so two people can't book it.
  const [slot] = await db.update(t.slots).set({ booked: true }).where(and(eq(t.slots.id, slotId), eq(t.slots.proId, pro.id), eq(t.slots.booked, false), gt(t.slots.startsAt, new Date()))).returning();
  if (!slot) redirect(`/book/${handle}?error=slot`);
  const fee = Math.round(pro.consultPrice * FEES.consultTakeRate);
  const [b] = await db.insert(t.bookings).values({ clientId: user.id, proId: pro.id, slotId: slot.id, startsAt: slot.startsAt, mode, price: pro.consultPrice, platformFee: fee, intake }).returning();
  if (!user.goal) await db.update(t.users).set({ goal: str(form.get("goal"), 200), dietType: str(form.get("diet"), 60) }).where(eq(t.users.id, user.id));
  const payId = await createPayment(user.id, "booking", b.id, b.price);
  redirect(`/pay/${payId}`);
}

export async function cancelBooking(form: FormData) {
  const user = await requireUser("client");
  const id = num(form.get("bookingId"));
  const db = await getDb();
  const [b] = await db.select().from(t.bookings).where(and(eq(t.bookings.id, id), eq(t.bookings.clientId, user.id)));
  if (!b) redirect("/me/bookings");
  if (b.status === "pending_payment") {
    await db.update(t.bookings).set({ status: "cancelled" }).where(eq(t.bookings.id, b.id));
    await db.update(t.slots).set({ booked: false }).where(eq(t.slots.id, b.slotId));
  } else if (b.status === "confirmed") {
    await db.update(t.bookings).set({ status: "refund_requested" }).where(eq(t.bookings.id, b.id));
    await db.insert(t.tickets).values({ userId: user.id, kind: "booking", refId: b.id, subject: `Cancel consult #${b.id}`, body: str(form.get("reason")) || "Please cancel and refund this consultation." });
  }
  revalidatePath(`/me/bookings/${id}`);
}

// ---------------- tracking ----------------

export async function estimateMealAction(base64: string, mediaType: string): Promise<MealEstimate | { error: string }> {
  const user = await getUser();
  if (!user) return { error: "Log in first." };
  if (!isPremium(user)) return { error: "Photo calorie AI is part of Premium." };
  if (!["image/jpeg", "image/png", "image/webp"].includes(mediaType) || base64.length > 3_000_000) return { error: "Use a JPEG, PNG or WebP photo under 2 MB." };
  return estimateMeal(base64, mediaType as "image/jpeg" | "image/png" | "image/webp");
}

export async function logMeal(form: FormData) {
  const user = await requireUser("client", "/me/track");
  const day = str(form.get("day"), 10);
  const db = await getDb();
  await db.insert(t.meals).values({
    userId: user.id,
    day: isDay(day) ? day : todayIST(),
    name: str(form.get("name"), 120) || "Meal",
    calories: Math.max(0, Math.min(5000, Math.round(num(form.get("calories")) || 0))),
    protein: Math.max(0, num(form.get("protein")) || 0),
    carbs: Math.max(0, num(form.get("carbs")) || 0),
    fat: Math.max(0, num(form.get("fat")) || 0),
    source: form.get("source") === "ai" ? "ai" : "manual",
  });
  revalidatePath("/me/track");
  revalidatePath("/me");
}

export async function deleteMeal(form: FormData) {
  const user = await requireUser("client");
  const db = await getDb();
  await db.delete(t.meals).where(and(eq(t.meals.id, num(form.get("id"))), eq(t.meals.userId, user.id)));
  revalidatePath("/me/track");
}

export async function logWorkout(form: FormData) {
  const user = await requireUser("client", "/me/track");
  const day = str(form.get("day"), 10);
  const minutes = Math.max(1, Math.min(600, Math.round(num(form.get("minutes")) || 0)));
  const type = str(form.get("type"), 60) || "Workout";
  const perMin: Record<string, number> = { Strength: 5.5, "Brisk walk": 4.5, Running: 10, Yoga: 3, Cycling: 8, Sports: 7 };
  const db = await getDb();
  await db.insert(t.workouts).values({ userId: user.id, day: isDay(day) ? day : todayIST(), type, minutes, caloriesBurned: Math.round(minutes * (perMin[type] ?? 5)) });
  revalidatePath("/me/track");
}

export async function logWeight(form: FormData) {
  const user = await requireUser("client", "/me/track");
  const kg = num(form.get("kg"));
  if (!(kg > 20 && kg < 300)) return;
  const day = todayIST();
  const db = await getDb();
  await db.delete(t.weights).where(and(eq(t.weights.userId, user.id), eq(t.weights.day, day)));
  await db.insert(t.weights).values({ userId: user.id, day, kg: Math.round(kg * 10) / 10 });
  revalidatePath("/me/track");
  revalidatePath("/me/record");
}

export async function addLabResult(form: FormData) {
  const user = await requireUser("client", "/me/record");
  const day = str(form.get("day"), 10);
  const test = str(form.get("test"), 80), value = str(form.get("value"), 30);
  if (!test || !value) return;
  const db = await getDb();
  await db.insert(t.labResults).values({ userId: user.id, day: isDay(day) ? day : todayIST(), test, value, unit: str(form.get("unit"), 20), note: str(form.get("note"), 120) });
  revalidatePath("/me/record");
}

export async function updateProfile(form: FormData) {
  const user = await requireUser("client", "/me/record");
  const db = await getDb();
  await db.update(t.users).set({
    name: str(form.get("name"), 80) || user.name,
    goal: str(form.get("goal"), 200),
    dietType: str(form.get("dietType"), 60),
    targetCalories: Math.max(800, Math.min(5000, Math.round(num(form.get("targetCalories")) || user.targetCalories))),
    targetProtein: Math.max(20, Math.min(300, Math.round(num(form.get("targetProtein")) || user.targetProtein))),
  }).where(eq(t.users.id, user.id));
  revalidatePath("/me/record");
}

// ---------------- premium & support ----------------

export async function buyPremium() {
  const user = await requireUser("client", "/me/premium");
  const payId = await createPayment(user.id, "premium", user.id, FEES.premiumPrice);
  redirect(`/pay/${payId}`);
}

export async function createTicket(form: FormData) {
  const user = await requireUser(undefined, "/me/support");
  const subject = str(form.get("subject"), 120), body = str(form.get("body"), 2000);
  if (!subject || !body) return;
  const db = await getDb();
  await db.insert(t.tickets).values({ userId: user.id, subject, body });
  revalidatePath("/me/support");
}

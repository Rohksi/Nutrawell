"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, gt, inArray } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { getPro, getUser, requireUser } from "@/lib/auth";
import { bookingFor } from "@/lib/access";
import { createPayment } from "@/lib/payments";
import { FEES, istTime } from "@/lib/util";

const str = (v: FormDataEntryValue | null, max = 500) => String(v ?? "").trim().slice(0, max);
const num = (v: FormDataEntryValue | null) => Number(v ?? NaN);

async function requirePro() {
  const user = await requireUser("pro", "/pro");
  const pro = await getPro(user.id);
  if (!pro) redirect("/pro/onboarding");
  return { user, pro };
}

export type OnboardState = { error?: string };

export async function becomePro(_: OnboardState, form: FormData): Promise<OnboardState> {
  const user = await getUser();
  if (!user) redirect("/login?next=/pro/onboarding");
  if (user.role === "brand" || user.role === "admin") return { error: "This number is already used for another account type." };
  if (await getPro(user.id)) redirect("/pro");
  const handle = str(form.get("handle"), 30).toLowerCase();
  if (!/^[a-z0-9_.]{3,30}$/.test(handle)) return { error: "Handle: 3–30 lowercase letters, numbers, dots or underscores." };
  const displayName = str(form.get("displayName"), 80), title = str(form.get("title"), 80), licenseNo = str(form.get("licenseNo"), 40);
  if (!displayName || !title || !licenseNo) return { error: "Name, title and licence number are required." };
  const db = await getDb();
  const [taken] = await db.select().from(t.professionals).where(eq(t.professionals.handle, handle));
  if (taken) return { error: "That handle is taken." };
  let referredByProId: number | null = null;
  const code = str(form.get("referral"), 20).toUpperCase();
  if (code) {
    const [ref] = await db.select().from(t.professionals).where(eq(t.professionals.referralCode, code));
    if (!ref) return { error: "That referral code doesn't exist." };
    referredByProId = ref.id;
  }
  const referralCode = (handle.replace(/[^a-z0-9]/g, "").slice(0, 8) + Math.floor(100 + Math.random() * 900)).toUpperCase();
  await db.insert(t.professionals).values({
    userId: user.id, handle, displayName, title, licenseNo, referralCode, referredByProId,
    bio: str(form.get("bio"), 600), specialties: str(form.get("specialties"), 200), instagram: str(form.get("instagram"), 40).replace(/^@/, ""),
    followers: Math.max(0, Math.round(num(form.get("followers")) || 0)),
    consultPrice: Math.max(100, Math.min(10000, Math.round(num(form.get("consultPrice")) || 500))),
  });
  await db.update(t.users).set({ role: "pro", name: user.name || displayName }).where(eq(t.users.id, user.id));
  redirect("/pro");
}

export async function updateProProfile(form: FormData) {
  const { pro } = await requirePro();
  const db = await getDb();
  await db.update(t.professionals).set({
    bio: str(form.get("bio"), 600), specialties: str(form.get("specialties"), 200),
    consultPrice: Math.max(100, Math.min(10000, Math.round(num(form.get("consultPrice")) || pro.consultPrice))),
  }).where(eq(t.professionals.id, pro.id));
  revalidatePath("/pro/earnings");
}

export async function addSlots(form: FormData) {
  const { pro } = await requirePro();
  const day = str(form.get("day"), 10);
  const times = form.getAll("times").map(String).filter((x) => /^\d{2}:\d{2}$/.test(x));
  const repeat = Math.max(1, Math.min(14, Math.round(num(form.get("repeat")) || 1)));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || times.length === 0) return;
  const db = await getDb();
  const existing = await db.select().from(t.slots).where(and(eq(t.slots.proId, pro.id), gt(t.slots.startsAt, new Date())));
  const have = new Set(existing.map((s) => s.startsAt.getTime()));
  const rows: { proId: number; startsAt: Date }[] = [];
  const base = new Date(day + "T12:00:00+05:30");
  for (let i = 0; i < repeat; i++) {
    const d = new Date(base.getTime() + i * 86400000).toISOString().slice(0, 10);
    for (const tm of times) {
      const at = istTime(d, tm);
      if (at > new Date() && !have.has(at.getTime())) rows.push({ proId: pro.id, startsAt: at });
    }
  }
  if (rows.length) await db.insert(t.slots).values(rows);
  revalidatePath("/pro/availability");
}

export async function deleteSlot(form: FormData) {
  const { pro } = await requirePro();
  const db = await getDb();
  await db.delete(t.slots).where(and(eq(t.slots.id, num(form.get("id"))), eq(t.slots.proId, pro.id), eq(t.slots.booked, false)));
  revalidatePath("/pro/availability");
}

async function proBooking(bookingId: number) {
  const { user, pro } = await requirePro();
  const row = await bookingFor(user, bookingId);
  if (!row || row.pro.id !== pro.id) redirect("/pro");
  return { pro, b: row.b };
}

export async function saveNotes(form: FormData) {
  const { b } = await proBooking(num(form.get("bookingId")));
  const db = await getDb();
  await db.update(t.bookings).set({ proNotes: str(form.get("notes"), 3000) }).where(eq(t.bookings.id, b.id));
  revalidatePath(`/pro/bookings/${b.id}`);
}

export async function completeBooking(form: FormData) {
  const { pro, b } = await proBooking(num(form.get("bookingId")));
  if (b.status !== "confirmed") return;
  const db = await getDb();
  await db.update(t.bookings).set({ status: "completed" }).where(eq(t.bookings.id, b.id));
  // First completed consult by a referred creator earns the referrer their reward.
  if (pro.referredByProId) {
    await db.update(t.referralRewards).set({ status: "earned" }).where(and(eq(t.referralRewards.refereeProId, pro.id), eq(t.referralRewards.status, "pending")));
  }
  revalidatePath(`/pro/bookings/${b.id}`);
}

export async function createPrescription(form: FormData) {
  const { pro, b } = await proBooking(num(form.get("bookingId")));
  if (!["confirmed", "completed"].includes(b.status)) return;
  const db = await getDb();
  const items: { label: string; dosage: string; category: string; options: number[] }[] = [];
  for (let i = 0; i < 4; i++) {
    const label = str(form.get(`label_${i}`), 80);
    const options = form.getAll(`opt_${i}`).map(Number).filter(Number.isInteger).slice(0, 3);
    if (!label || options.length === 0) continue;
    items.push({ label, dosage: str(form.get(`dosage_${i}`), 200), category: str(form.get(`category_${i}`), 30), options });
  }
  if (items.length === 0) redirect(`/pro/bookings/${b.id}?rx=empty`);
  const allIds = items.flatMap((i) => i.options);
  const valid = new Set((await db.select({ id: t.products.id }).from(t.products).where(and(inArray(t.products.id, allIds), eq(t.products.approved, true)))).map((p) => p.id));
  const [rx] = await db.insert(t.prescriptions).values({ bookingId: b.id, proId: pro.id, clientId: b.clientId, notes: str(form.get("notes"), 1000) }).returning();
  for (const it of items) {
    const [row] = await db.insert(t.rxItems).values({ rxId: rx.id, label: it.label, dosage: it.dosage, category: it.category }).returning();
    const opts = it.options.filter((id) => valid.has(id));
    if (opts.length) await db.insert(t.rxOptions).values(opts.map((productId) => ({ rxItemId: row.id, productId })));
  }
  await db.insert(t.messages).values({ bookingId: b.id, senderId: (await requireUser()).id, body: "I've added your prescription. Open it from this consult page to compare options and order." });
  revalidatePath(`/pro/bookings/${b.id}`);
}

export async function togglePick(form: FormData) {
  const { pro } = await requirePro();
  const productId = num(form.get("productId"));
  const db = await getDb();
  const [existing] = await db.select().from(t.picks).where(and(eq(t.picks.proId, pro.id), eq(t.picks.productId, productId)));
  if (existing) await db.delete(t.picks).where(eq(t.picks.id, existing.id));
  else await db.insert(t.picks).values({ proId: pro.id, productId, note: str(form.get("note"), 80) });
  revalidatePath("/pro/earnings");
}

export async function buyProPlan() {
  const { user, pro } = await requirePro();
  const payId = await createPayment(user.id, "pro_plan", pro.id, FEES.proPlanPrice);
  redirect(`/pay/${payId}`);
}

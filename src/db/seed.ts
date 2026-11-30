import { sql } from "drizzle-orm";
import type { DB } from "./index";
import * as t from "./schema";
import { addDays, istTime, todayIST, FEES } from "@/lib/util";

// Sample data so the site is usable on first start. Creators, brands and the
// demo client are fictional. Runs only when the users table is empty.
export async function seedIfEmpty(db: DB) {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(t.users);
  if (Number(n) > 0) return;

  const now = new Date();
  const ins = async <T extends { id: number }>(q: Promise<T[]>) => (await q)[0];

  // ---- users ----
  await ins(db.insert(t.users).values({ phone: "9000000001", name: "Nutrawell Admin", role: "admin" }).returning());
  const proUsers = await db.insert(t.users).values([
    { phone: "9000000002", name: "Aanya Mehra", role: "pro" },
    { phone: "9000000003", name: "Kabir Sethi", role: "pro" },
    { phone: "9000000004", name: "Meera Iyer", role: "pro" },
    { phone: "9000000005", name: "Ishita Rao", role: "pro" },
  ]).returning();
  const brandUsers = await db.insert(t.users).values([
    { phone: "9000000006", name: "PureLeaf team", role: "brand" },
    { phone: "9000000007", name: "Ironroot team", role: "brand" },
    { phone: "9000000008", name: "Vedagreen team", role: "brand" },
    { phone: "9000000009", name: "DailyD team", role: "brand" },
  ]).returning();

  // ---- professionals ----
  const [aanya, kabir, meera, ishita] = await db.insert(t.professionals).values([
    { userId: proUsers[0].id, handle: "aanya", displayName: "Dt. Aanya Mehra", title: "Clinical nutritionist", bio: "PCOS, thyroid and sustainable fat loss on Indian vegetarian diets. 8 years in clinical practice.", specialties: "PCOS, Fat loss, Thyroid", instagram: "aanya.eats.right", followers: 1200000, licenseNo: "IDA-DL-20417", verified: true, consultPrice: 500, referralCode: "AANYA2K" },
    { userId: proUsers[1].id, handle: "drkabir", displayName: "Dr. Kabir Sethi", title: "Sports medicine doctor", bio: "MBBS, MD (Sports Medicine). Strength, recovery and supplements that actually have evidence.", specialties: "Muscle gain, Recovery, Supplements", instagram: "dr.kabir.lifts", followers: 640000, licenseNo: "NMC-71-55821", verified: true, consultPrice: 800, referralCode: "KABIR2K", plan: "pro", planUntil: addDays(now, 20) },
    { userId: proUsers[2].id, handle: "meeraeats", displayName: "Dt. Meera Iyer", title: "Diabetes educator & dietitian", bio: "Helping South Indian families manage blood sugar without giving up rice.", specialties: "Diabetes, Heart health, Family meals", instagram: "meera.eats.smart", followers: 310000, licenseNo: "IDA-TN-11932", verified: true, consultPrice: 600, referralCode: "MEERA2K" },
    { userId: proUsers[3].id, handle: "ishitaplates", displayName: "Dt. Ishita Rao", title: "Gut health nutritionist", bio: "Bloating, IBS and gut-friendly meal plans.", specialties: "Gut health, IBS", instagram: "ishita.plates", followers: 95000, licenseNo: "IDA-KA-30211", verified: false, consultPrice: 450, referralCode: "ISHITA2K" },
  ]).returning();
  await db.update(t.professionals).set({ referredByProId: aanya.id }).where(sql`${t.professionals.id} in (${kabir.id}, ${ishita.id})`);
  await db.insert(t.referralRewards).values({ referrerProId: aanya.id, refereeProId: kabir.id, amount: FEES.referralReward, status: "earned" });

  // ---- brands & products ----
  const [pureleaf, ironroot, vedagreen, dailyd] = await db.insert(t.brands).values([
    { userId: brandUsers[0].id, name: "PureLeaf Nutrition", fssaiLicense: "10021011000123", verified: true, shelfUntil: addDays(now, 18) },
    { userId: brandUsers[1].id, name: "Ironroot Labs", fssaiLicense: "10022022000456", verified: true },
    { userId: brandUsers[2].id, name: "Vedagreen Naturals", fssaiLicense: "10023033000789", verified: true },
    { userId: brandUsers[3].id, name: "DailyD Health", fssaiLicense: "10024044000321", verified: true },
  ]).returning();
  const P = (brandId: number, name: string, category: string, price: number, supplierCost: number, servings: number, servingSize: string, proteinPerServing: number | null, labTested: boolean, description: string, extra: Partial<typeof t.products.$inferInsert> = {}) =>
    ({ brandId, name, category, price, supplierCost, servings, servingSize, proteinPerServing, labTested, description, labReport: labTested ? "Third-party batch test: protein content within 3% of label, no aflatoxins or heavy metals detected." : "", fssaiNo: "1002" + String(brandId).padStart(10, "0"), approved: true, ...extra });
  const prods = await db.insert(t.products).values([
    P(pureleaf.id, "PureLeaf Raw Whey Concentrate 1 kg", "whey", 1899, 1250, 33, "30 g scoop", 24, true, "Unflavoured whey concentrate, no added sugar."),
    P(ironroot.id, "Ironroot Whey Isolate 1 kg", "whey", 2499, 1700, 30, "33 g scoop", 27, true, "Cold-filtered isolate, low lactose."),
    P(vedagreen.id, "Vedagreen Pea + Brown Rice Protein 1 kg", "plant-protein", 1599, 1050, 30, "33 g scoop", 22, true, "Vegan blend with a complete amino profile."),
    P(ironroot.id, "Ironroot Plant Protein 1 kg", "plant-protein", 1749, 1150, 30, "33 g scoop", 21, false, "Pea, soy and quinoa blend."),
    P(dailyd.id, "DailyD Vitamin D3 2000 IU + K2", "vitamin-d", 449, 260, 60, "1 capsule", null, true, "D3 with MK-7 for calcium routing."),
    P(dailyd.id, "DailyD Vitamin D3 Drops", "vitamin-d", 399, 230, 60, "4 drops", null, true, "Easy dosing for the whole family."),
    P(vedagreen.id, "Vedagreen Vegan D3 (lichen)", "vitamin-d", 499, 300, 60, "1 tablet", null, false, "Plant-sourced D3."),
    P(pureleaf.id, "PureLeaf Omega-3 Fish Oil", "omega-3", 699, 430, 60, "1 softgel", null, true, "600 mg EPA + DHA per softgel."),
    P(vedagreen.id, "Vedagreen Algal Omega-3", "omega-3", 1099, 700, 30, "1 softgel", null, true, "Vegan DHA + EPA from algae."),
    P(dailyd.id, "DailyD Women's Multivitamin", "multivitamin", 599, 360, 60, "1 tablet", null, true, "Iron, folate and B12 for women."),
    P(ironroot.id, "Ironroot Daily Multi", "multivitamin", 549, 330, 60, "1 tablet", null, false, "Everyday multivitamin and minerals."),
    P(ironroot.id, "Ironroot Creatine Monohydrate 250 g", "creatine", 899, 540, 83, "3 g", null, true, "Micronised, unflavoured."),
    P(pureleaf.id, "PureLeaf Creatine 250 g", "creatine", 799, 480, 83, "3 g", null, true, "Fulfilled by our retail partner.", { fulfilment: "affiliate", supplierCost: 0 }),
    P(vedagreen.id, "Vedagreen Psyllium Husk 200 g", "fibre", 299, 170, 40, "5 g", null, false, "Soluble fibre for gut health."),
    P(ironroot.id, "Ironroot Electrolyte Mix (20 sachets)", "electrolytes", 449, 270, 20, "1 sachet", null, false, "Awaiting review.", { approved: false }),
  ]).returning();
  const byName = (s: string) => prods.find((p) => p.name.startsWith(s))!;
  await db.insert(t.picks).values([
    { proId: aanya.id, productId: byName("PureLeaf Raw Whey").id, note: "My go-to unflavoured whey" },
    { proId: aanya.id, productId: byName("DailyD Vitamin D3 2000").id, note: "Most of my clients test low" },
    { proId: aanya.id, productId: byName("Vedagreen Algal").id, note: "Vegan omega-3" },
    { proId: kabir.id, productId: byName("Ironroot Creatine").id, note: "The most studied supplement there is" },
    { proId: kabir.id, productId: byName("Ironroot Whey Isolate").id, note: "If dairy upsets you" },
    { proId: meera.id, productId: byName("Vedagreen Psyllium").id, note: "Slows the sugar spike after meals" },
  ]);

  // ---- slots for the next 7 days ----
  const times = ["10:00", "13:30", "18:30", "20:00"];
  const slotRows: (typeof t.slots.$inferInsert)[] = [];
  for (const pro of [aanya, kabir, meera]) {
    for (let d = 1; d <= 7; d++) for (const tm of times) slotRows.push({ proId: pro.id, startsAt: istTime(todayIST(d), tm) });
  }
  await db.insert(t.slots).values(slotRows);

  // ---- demo client with history ----
  const neha = await ins(db.insert(t.users).values({ phone: "9000000010", name: "Neha Patel", role: "client", premiumUntil: addDays(now, 21), referredByProId: aanya.id, goal: "Lose 6 kg, fix low vitamin D", dietType: "Vegetarian", targetCalories: 1700, targetProtein: 75 }).returning());

  const pastSlot = await ins(db.insert(t.slots).values({ proId: aanya.id, startsAt: istTime(todayIST(-10), "18:30"), booked: true }).returning());
  const pastBooking = await ins(db.insert(t.bookings).values({ clientId: neha.id, proId: aanya.id, slotId: pastSlot.id, startsAt: pastSlot.startsAt, mode: "call", status: "completed", price: 500, platformFee: 50, intake: "Goal: lose 6 kg\nDiet: vegetarian\nConditions: none\nLatest labs: Vitamin D 18 ng/mL", proNotes: "Protein intake ~40 g/day. Target 75 g. Start D3. Review in 3 weeks." }).returning());
  await db.insert(t.messages).values([
    { bookingId: pastBooking.id, senderId: neha.id, body: "Hi! Uploaded my vitamin D report in my record." },
    { bookingId: pastBooking.id, senderId: proUsers[0].id, body: "Thanks Neha, 18 ng/mL is low. We'll fix it, see you on the call." },
    { bookingId: pastBooking.id, senderId: proUsers[0].id, body: "Your prescription is up. Pick whichever whey suits your budget." },
  ]);
  const upSlot = await db.select().from(t.slots).where(sql`${t.slots.proId} = ${aanya.id} and ${t.slots.booked} = false`).orderBy(t.slots.startsAt).limit(6);
  const nextSlot = upSlot[5];
  await db.update(t.slots).set({ booked: true }).where(sql`${t.slots.id} = ${nextSlot.id}`);
  const upBooking = await ins(db.insert(t.bookings).values({ clientId: neha.id, proId: aanya.id, slotId: nextSlot.id, startsAt: nextSlot.startsAt, mode: "chat", status: "confirmed", price: 500, platformFee: 50, intake: "Follow-up: 3 weeks on the plan" }).returning());

  const rx = await ins(db.insert(t.prescriptions).values({ bookingId: pastBooking.id, proId: aanya.id, clientId: neha.id, notes: "Hit 75 g protein a day: whey covers the gap your meals leave. D3 daily with lunch for 12 weeks, then retest." }).returning());
  const [rxWhey, rxD3] = await db.insert(t.rxItems).values([
    { rxId: rx.id, label: "Protein top-up", dosage: "1 scoop (≈25 g protein) daily after workout", category: "whey" },
    { rxId: rx.id, label: "Vitamin D3", dosage: "2000 IU daily with lunch, 12 weeks", category: "vitamin-d" },
  ]).returning();
  await db.insert(t.rxOptions).values([
    { rxItemId: rxWhey.id, productId: byName("PureLeaf Raw Whey").id },
    { rxItemId: rxWhey.id, productId: byName("Ironroot Whey Isolate").id },
    { rxItemId: rxWhey.id, productId: byName("Vedagreen Pea").id },
    { rxItemId: rxD3.id, productId: byName("DailyD Vitamin D3 2000").id },
    { rxItemId: rxD3.id, productId: byName("DailyD Vitamin D3 Drops").id },
  ]);

  const whey = byName("PureLeaf Raw Whey"), d3 = byName("DailyD Vitamin D3 Drops");
  const order = await ins(db.insert(t.orders).values({ userId: neha.id, total: whey.price + d3.price, status: "delivered", address: "14 Model Town, Patiala, Punjab 147001", createdAt: addDays(now, -9) }).returning());
  await db.insert(t.orderItems).values([
    { orderId: order.id, productId: whey.id, qty: 1, price: whey.price, supplierCost: whey.supplierCost, fulfilment: whey.fulfilment, proId: aanya.id },
    { orderId: order.id, productId: d3.id, qty: 1, price: d3.price, supplierCost: d3.supplierCost, fulfilment: d3.fulfilment, proId: aanya.id },
  ]);
  await db.insert(t.payments).values([
    { userId: neha.id, purpose: "booking", refId: pastBooking.id, amount: 500, status: "paid", createdAt: addDays(now, -11) },
    { userId: neha.id, purpose: "booking", refId: upBooking.id, amount: 500, status: "paid", createdAt: addDays(now, -1) },
    { userId: neha.id, purpose: "order", refId: order.id, amount: order.total, status: "paid", createdAt: addDays(now, -9) },
    { userId: neha.id, purpose: "premium", refId: neha.id, amount: FEES.premiumPrice, status: "paid", createdAt: addDays(now, -9) },
    { userId: brandUsers[0].id, purpose: "shelf", refId: pureleaf.id, amount: FEES.shelfPrice, status: "paid", createdAt: addDays(now, -12) },
    { userId: proUsers[1].id, purpose: "pro_plan", refId: kabir.id, amount: FEES.proPlanPrice, status: "paid", createdAt: addDays(now, -10) },
  ]);

  // 8 weeks of weights, 14 days of meals and workouts
  const w = [78.4, 77.9, 77.3, 76.8, 76.2, 75.9, 75.3, 74.9];
  await db.insert(t.weights).values(w.map((kg, i) => ({ userId: neha.id, day: todayIST(-(7 - i) * 7), kg })));
  const mealPlan: [string, number, number][] = [["Poha with peanuts", 330, 9], ["Paneer bhurji + 2 phulka", 460, 26], ["Whey shake", 130, 24], ["Dal, rice, sabzi", 540, 17], ["Roasted chana", 160, 9]];
  const mealRows: (typeof t.meals.$inferInsert)[] = [];
  const wkRows: (typeof t.workouts.$inferInsert)[] = [];
  for (let d = -13; d <= 0; d++) {
    const day = todayIST(d);
    const take = d === 0 ? 2 : 5;
    mealPlan.slice(0, take).forEach(([name, kcal, p], i) => mealRows.push({ userId: neha.id, day, name, calories: kcal + ((d * 7 + i * 13) % 40), protein: p, carbs: Math.round(kcal * 0.12), fat: Math.round(kcal * 0.03), source: i === 1 ? "ai" : "manual" }));
    if (d % 2 === 0) wkRows.push({ userId: neha.id, day, type: d % 4 === 0 ? "Strength" : "Brisk walk", minutes: d % 4 === 0 ? 40 : 35, caloriesBurned: d % 4 === 0 ? 220 : 160 });
  }
  await db.insert(t.meals).values(mealRows);
  await db.insert(t.workouts).values(wkRows);
  await db.insert(t.labResults).values([
    { userId: neha.id, day: todayIST(-12), test: "Vitamin D (25-OH)", value: "18", unit: "ng/mL", note: "Deficient (<20)" },
    { userId: neha.id, day: todayIST(-12), test: "HbA1c", value: "5.6", unit: "%", note: "Normal" },
    { userId: neha.id, day: todayIST(-12), test: "Haemoglobin", value: "11.8", unit: "g/dL", note: "Slightly low" },
  ]);
  await db.insert(t.tickets).values({ userId: neha.id, kind: "order", refId: order.id, subject: "Whey tub seal was loose", body: "The inner seal on my whey tub was loose when it arrived. Can I get a replacement?" });
}

"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { getBrand, getUser, requireUser } from "@/lib/auth";
import { createPayment } from "@/lib/payments";
import { CATEGORIES, FEES } from "@/lib/util";

const str = (v: FormDataEntryValue | null, max = 500) => String(v ?? "").trim().slice(0, max);
const int = (v: FormDataEntryValue | null) => Math.round(Number(v ?? NaN));

async function requireBrand() {
  const user = await requireUser("brand", "/brand");
  const brand = await getBrand(user.id);
  if (!brand) redirect("/brand/onboarding");
  return { user, brand };
}

export type BrandState = { error?: string };

export async function becomeBrand(_: BrandState, form: FormData): Promise<BrandState> {
  const user = await getUser();
  if (!user) redirect("/login?next=/brand/onboarding");
  if (user.role !== "client" && user.role !== "brand") return { error: "This number is already used for another account type." };
  if (await getBrand(user.id)) redirect("/brand");
  const name = str(form.get("name"), 80), fssai = str(form.get("fssai"), 20).replace(/\s/g, "");
  if (!name) return { error: "Brand name is required." };
  if (!/^\d{14}$/.test(fssai)) return { error: "FSSAI licence numbers are 14 digits." };
  const db = await getDb();
  await db.insert(t.brands).values({ userId: user.id, name, fssaiLicense: fssai });
  await db.update(t.users).set({ role: "brand", name: user.name || `${name} team` }).where(eq(t.users.id, user.id));
  redirect("/brand");
}

export async function saveProduct(form: FormData) {
  const { brand } = await requireBrand();
  const id = int(form.get("id"));
  const category = str(form.get("category"), 30);
  const price = int(form.get("price")), supplierCost = int(form.get("supplierCost")), servings = int(form.get("servings"));
  if (!CATEGORIES[category] || !(price > 0) || !(supplierCost >= 0) || !(servings > 0)) redirect("/brand/products?error=1");
  const protein = Number(form.get("proteinPerServing"));
  const values = {
    name: str(form.get("name"), 120), category, description: str(form.get("description"), 600), price, supplierCost, servings,
    servingSize: str(form.get("servingSize"), 40), proteinPerServing: protein > 0 ? protein : null,
    labTested: form.get("labTested") === "on", labReport: str(form.get("labReport"), 600), fssaiNo: str(form.get("fssaiNo"), 20) || brand.fssaiLicense,
    fulfilment: form.get("fulfilment") === "affiliate" ? "affiliate" : "supplier", affiliateUrl: str(form.get("affiliateUrl"), 300),
  };
  if (!values.name) redirect("/brand/products?error=1");
  const db = await getDb();
  if (Number.isInteger(id) && id > 0) {
    // Edits go back to review so listed claims stay checked.
    await db.update(t.products).set({ ...values, approved: false }).where(and(eq(t.products.id, id), eq(t.products.brandId, brand.id)));
  } else {
    await db.insert(t.products).values({ ...values, brandId: brand.id });
  }
  revalidatePath("/brand/products");
  redirect("/brand/products?saved=1");
}

export async function toggleProductActive(form: FormData) {
  const { brand } = await requireBrand();
  const db = await getDb();
  const [p] = await db.select().from(t.products).where(and(eq(t.products.id, int(form.get("id"))), eq(t.products.brandId, brand.id)));
  if (p) await db.update(t.products).set({ active: !p.active }).where(eq(t.products.id, p.id));
  revalidatePath("/brand/products");
}

export async function buyShelf() {
  const { user, brand } = await requireBrand();
  if (!brand.verified) redirect("/brand?error=unverified");
  const payId = await createPayment(user.id, "shelf", brand.id, FEES.shelfPrice);
  redirect(`/pay/${payId}`);
}

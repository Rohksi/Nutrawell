import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { getDb, schema as t } from "@/db";

export type CatalogProduct = typeof t.products.$inferSelect & { brandName: string; featured: boolean };

/** Approved, active products with brand name and whether the brand's shelf placement is live. */
export async function listProducts(opts: { category?: string; ids?: number[] } = {}): Promise<CatalogProduct[]> {
  const db = await getDb();
  const where = [eq(t.products.approved, true), eq(t.products.active, true)];
  if (opts.category) where.push(eq(t.products.category, opts.category));
  if (opts.ids) {
    if (opts.ids.length === 0) return [];
    where.push(inArray(t.products.id, opts.ids));
  }
  const rows = await db
    .select({ p: t.products, brandName: t.brands.name, shelfUntil: t.brands.shelfUntil })
    .from(t.products)
    .innerJoin(t.brands, eq(t.products.brandId, t.brands.id))
    .where(and(...where));
  const now = Date.now();
  return rows
    .map((r) => ({ ...r.p, brandName: r.brandName, featured: !!r.shelfUntil && r.shelfUntil.getTime() > now }))
    .sort((a, b) => Number(b.featured) - Number(a.featured) || a.price - b.price);
}

export function perServing(p: { price: number; servings: number }) {
  return p.price / Math.max(1, p.servings);
}

/** Rupees for every 10 g of protein, the fairest way to compare protein powders. */
export function per10gProtein(p: { price: number; servings: number; proteinPerServing: number | null }) {
  if (!p.proteinPerServing) return null;
  return (perServing(p) / p.proteinPerServing) * 10;
}

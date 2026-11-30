import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { getBrand, requireUser } from "@/lib/auth";
import { CATEGORIES, FEES, inr } from "@/lib/util";
import { Card, Notice, Page, PageTitle } from "@/components/ui";
import { saveProduct, toggleProductActive } from "@/app/actions/brand";

export const metadata = { title: "Products" };

type Prod = typeof t.products.$inferSelect;

function ProductForm({ p }: { p?: Prod }) {
  const f = (k: string) => `${k}-${p?.id ?? "new"}`;
  return (
    <form action={saveProduct} className="grid gap-3 sm:grid-cols-2">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="sm:col-span-2"><label className="label" htmlFor={f("name")}>Name</label><input id={f("name")} name="name" required defaultValue={p?.name} className="input" /></div>
      <div><label className="label" htmlFor={f("cat")}>Category</label><select id={f("cat")} name="category" defaultValue={p?.category ?? "whey"} className="input">{Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      <div><label className="label" htmlFor={f("ful")}>Fulfilment</label><select id={f("ful")} name="fulfilment" defaultValue={p?.fulfilment ?? "supplier"} className="input"><option value="supplier">We ship to customers</option><option value="affiliate">Retail partner ships</option></select></div>
      <div><label className="label" htmlFor={f("price")}>MRP / selling price (₹)</label><input id={f("price")} name="price" type="number" min={1} required defaultValue={p?.price} className="input" /></div>
      <div><label className="label" htmlFor={f("cost")}>Price to Nutrawell (₹)</label><input id={f("cost")} name="supplierCost" type="number" min={0} required defaultValue={p?.supplierCost} className="input" /></div>
      <div><label className="label" htmlFor={f("serv")}>Servings per pack</label><input id={f("serv")} name="servings" type="number" min={1} required defaultValue={p?.servings} className="input" /></div>
      <div><label className="label" htmlFor={f("size")}>Serving size</label><input id={f("size")} name="servingSize" defaultValue={p?.servingSize} className="input" placeholder="30 g scoop" /></div>
      <div><label className="label" htmlFor={f("prot")}>Protein per serving (g, if any)</label><input id={f("prot")} name="proteinPerServing" type="number" step="0.1" min={0} defaultValue={p?.proteinPerServing ?? ""} className="input" /></div>
      <div><label className="label" htmlFor={f("fssai")}>Product FSSAI no.</label><input id={f("fssai")} name="fssaiNo" defaultValue={p?.fssaiNo} className="input" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor={f("desc")}>Description</label><textarea id={f("desc")} name="description" rows={2} defaultValue={p?.description} className="input" /></div>
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="labTested" defaultChecked={p?.labTested} className="accent-[#164B35]" /> Third-party lab tested</label>
      <div className="sm:col-span-2"><label className="label" htmlFor={f("lab")}>Lab report summary</label><textarea id={f("lab")} name="labReport" rows={2} defaultValue={p?.labReport} className="input" placeholder="Lab name, batch, protein content found, contaminants tested" /></div>
      <button className="btn-primary sm:col-span-2">{p ? "Save changes (goes back to review)" : "Submit for review"}</button>
    </form>
  );
}

export default async function BrandProducts({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser("brand", "/brand/products");
  const brand = await getBrand(user.id);
  if (!brand) redirect("/brand/onboarding");
  const db = await getDb();
  const products = await db.select().from(t.products).where(eq(t.products.brandId, brand.id));
  return (
    <Page>
      <PageTitle eyebrow={brand.name} title="Products" sub="New products and edits are checked by our team before they go live, usually within a day." />
      {sp.saved && <Notice tone="ok">Saved. It will go live after review.</Notice>}
      {sp.error && <Notice tone="warn">Check the name, category, prices and servings.</Notice>}
      <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <Card title="Add a product"><ProductForm /></Card>
        <div className="space-y-3">
          {products.map((p) => (
            <details key={p.id} className="card p-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                <span><b className="block">{p.name}</b><span className="text-sm text-ink-muted">{CATEGORIES[p.category]} · {inr(p.price)} · {p.fulfilment === "affiliate" ? `partner shipped, ${FEES.affiliateCommission * 100}% commission` : `margin to Nutrawell ${inr(p.price - p.supplierCost)}`}</span></span>
                {!p.approved ? <span className="pill bg-gold-soft text-gold-deep">In review</span> : p.active ? <span className="pill bg-forest-50 text-forest">Live</span> : <span className="pill bg-line text-ink-muted">Paused</span>}
              </summary>
              <div className="mt-4 border-t border-line pt-4">
                <form action={toggleProductActive} className="mb-4"><input type="hidden" name="id" value={p.id} /><button className="btn-ghost btn-sm">{p.active ? "Pause listing" : "Resume listing"}</button></form>
                <ProductForm p={p} />
              </div>
            </details>
          ))}
        </div>
      </div>
    </Page>
  );
}

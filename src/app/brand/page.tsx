import Link from "next/link";
import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { getBrand, requireUser } from "@/lib/auth";
import { FEES, fmtDate, inr } from "@/lib/util";
import { Card, Empty, Notice, Page, PageTitle, Stat } from "@/components/ui";
import { buyShelf } from "@/app/actions/brand";

export const metadata = { title: "Brand dashboard" };

export default async function BrandHome({ searchParams }: { searchParams: Promise<{ shelf?: string; error?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser("brand", "/brand");
  const brand = await getBrand(user.id);
  if (!brand) redirect("/brand/onboarding");
  const db = await getDb();
  const products = await db.select().from(t.products).where(eq(t.products.brandId, brand.id));
  const ids = products.map((p) => p.id);
  const sales = ids.length
    ? await db.select({ i: t.orderItems, name: t.products.name }).from(t.orderItems)
        .innerJoin(t.orders, eq(t.orderItems.orderId, t.orders.id))
        .innerJoin(t.products, eq(t.orderItems.productId, t.products.id))
        .where(and(inArray(t.orderItems.productId, ids), inArray(t.orders.status, ["paid", "shipped", "delivered"])))
    : [];
  const rxMentions = ids.length ? await db.select().from(t.rxOptions).where(inArray(t.rxOptions.productId, ids)) : [];
  const units = sales.reduce((s, r) => s + r.i.qty, 0);
  const gmv = sales.reduce((s, r) => s + r.i.qty * r.i.price, 0);
  const shelfLive = brand.shelfUntil && brand.shelfUntil > new Date();
  const perProduct = products.map((p) => ({ p, units: sales.filter((s) => s.i.productId === p.id).reduce((a, s) => a + s.i.qty, 0), rx: rxMentions.filter((r) => r.productId === p.id).length }));

  return (
    <Page>
      <PageTitle eyebrow={brand.verified ? "Verified brand" : "Verification pending"} title={brand.name} sub={`FSSAI ${brand.fssaiLicense}`} action={<Link href="/brand/products" className="btn-primary">Manage products</Link>} />
      {sp.shelf && <Notice tone="ok">Featured shelf is live. Your products now show first in the shop and comparisons.</Notice>}
      {sp.error === "unverified" && <Notice tone="warn">Featured shelf opens once your FSSAI licence is verified.</Notice>}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Units sold" value={units} />
        <Stat label="Sales value" value={inr(gmv)} />
        <Stat label="In prescriptions" value={rxMentions.length} hint="times experts chose you" />
        <Stat label="Live products" value={products.filter((p) => p.approved && p.active).length} hint={`${products.filter((p) => !p.approved).length} in review`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card title="Product performance">
          {products.length === 0 ? <Empty title="No products yet"><Link href="/brand/products" className="underline">Add your first product</Link></Empty> : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Product</th><th>Status</th><th className="text-right">Units</th><th className="text-right">In Rx</th></tr></thead>
                <tbody>{perProduct.map(({ p, units, rx }) => (
                  <tr key={p.id}><td>{p.name}</td><td>{!p.approved ? <span className="pill bg-gold-soft text-gold-deep">In review</span> : p.active ? <span className="pill bg-forest-50 text-forest">Live</span> : <span className="pill bg-line text-ink-muted">Paused</span>}</td><td className="tabular text-right">{units}</td><td className="tabular text-right">{rx}</td></tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </Card>
        <div className={`h-fit rounded-2xl p-6 ${shelfLive ? "bg-forest text-cream" : "card"}`}>
          <p className={`text-xs font-bold uppercase tracking-[0.14em] ${shelfLive ? "text-gold" : "text-sage"}`}>Featured shelf</p>
          <p className="mt-2 font-display text-2xl">{shelfLive ? `Live until ${fmtDate(brand.shelfUntil!)}` : `${inr(FEES.shelfPrice)} / 30 days`}</p>
          <p className={`mt-2 text-sm ${shelfLive ? "text-cream/75" : "text-ink-muted"}`}>Show first in the shop, in brand comparisons and in experts' product pickers.</p>
          <form action={buyShelf}><button className={`${shelfLive ? "btn-gold" : "btn-primary"} mt-4 w-full`}>{shelfLive ? "Extend 30 days" : "Get featured"}</button></form>
        </div>
      </div>
    </Page>
  );
}

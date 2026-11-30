import Link from "next/link";
import { eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { inr } from "@/lib/util";
import { Empty, Notice, Page, PageTitle, ProductTile } from "@/components/ui";
import { checkout, setCartQty } from "@/app/actions/client";

export const metadata = { title: "Cart" };

export default async function Cart({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const user = await requireUser("client", "/me/cart");
  const db = await getDb();
  const rows = await db
    .select({ c: t.cartItems, p: t.products, brand: t.brands.name, pro: t.professionals.displayName })
    .from(t.cartItems)
    .innerJoin(t.products, eq(t.cartItems.productId, t.products.id))
    .innerJoin(t.brands, eq(t.products.brandId, t.brands.id))
    .leftJoin(t.professionals, eq(t.cartItems.proId, t.professionals.id))
    .where(eq(t.cartItems.userId, user.id));
  const total = rows.reduce((s, r) => s + r.p.price * r.c.qty, 0);

  return (
    <Page narrow>
      <PageTitle eyebrow="Cart" title="Your cart" action={<Link href="/me/orders" className="btn-ghost">Past orders</Link>} />
      {error === "address" && <Notice tone="warn">Add a full delivery address with pincode.</Notice>}
      {rows.length === 0 ? <Empty title="Your cart is empty"><Link href="/shop" className="underline">Browse verified supplements</Link></Empty> : (
        <div className="grid gap-5 md:grid-cols-[1.4fr_1fr]">
          <ul className="space-y-3">
            {rows.map(({ c, p, brand, pro }) => (
              <li key={c.id} className="card flex gap-4 p-3">
                <div className="w-24 shrink-0"><ProductTile name={p.name} category={p.category} /></div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-ink-muted">{brand}</p>
                  <p className="font-semibold leading-snug">{p.name}</p>
                  {pro && <p className="mt-0.5 text-xs text-sage">Prescribed by {pro}</p>}
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <form action={setCartQty} className="flex items-center gap-1.5">
                      <input type="hidden" name="id" value={c.id} />
                      <label className="sr-only" htmlFor={`qty-${c.id}`}>Quantity</label>
                      <select id={`qty-${c.id}`} name="qty" defaultValue={c.qty} className="input w-20 py-1.5">
                        {[0, 1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n === 0 ? "Remove" : n}</option>)}
                      </select>
                      <button className="btn-ghost btn-sm">Update</button>
                    </form>
                    <span className="tabular font-bold text-forest">{inr(p.price * c.qty)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <form action={checkout} className="card h-fit space-y-4 p-5">
            <div className="flex justify-between text-lg font-bold"><span>Total</span><span className="tabular">{inr(total)}</span></div>
            <p className="text-sm text-ink-muted">Free delivery. Ships from authorized suppliers in 2–4 days.</p>
            <div>
              <label className="label" htmlFor="address">Delivery address</label>
              <textarea id="address" name="address" rows={3} required minLength={10} className="input" placeholder="House, street, city, state, pincode" />
            </div>
            <button className="btn-primary w-full">Pay {inr(total)}</button>
          </form>
        </div>
      )}
    </Page>
  );
}

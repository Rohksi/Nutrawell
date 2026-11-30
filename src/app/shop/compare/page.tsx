import Link from "next/link";
import { listProducts, per10gProtein, perServing } from "@/lib/catalog";
import { CATEGORIES, inr } from "@/lib/util";
import { Page, PageTitle } from "@/components/ui";
import { addToCart } from "@/app/actions/client";

export const metadata = { title: "Compare brands" };

export default async function Compare({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const cat = category && CATEGORIES[category] ? category : "whey";
  const products = await listProducts({ category: cat });
  const isProtein = products.some((p) => p.proteinPerServing);
  const best = isProtein ? Math.min(...products.map((p) => per10gProtein(p) ?? Infinity)) : Math.min(...products.map(perServing));

  return (
    <Page>
      <PageTitle eyebrow="Brand comparison" title={`Compare ${CATEGORIES[cat].toLowerCase()}`} sub="Same job, different brands. The best value is highlighted." />
      <div className="mb-6 flex flex-wrap gap-2">
        {Object.entries(CATEGORIES).map(([k, v]) => (
          <Link key={k} href={`/shop/compare?category=${k}`} className={`pill px-3 py-1.5 ${cat === k ? "bg-forest text-cream" : "border border-line bg-white text-ink"}`}>{v}</Link>
        ))}
      </div>
      <div className="card overflow-x-auto">
        <table className="table min-w-[720px]">
          <thead>
            <tr>
              <th>Product</th><th>Price</th><th>Servings</th><th>Per serving</th>
              {isProtein && <><th>Protein / serving</th><th>₹ per 10 g protein</th></>}
              <th>Lab-tested</th><th>FSSAI</th><th></th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const value = isProtein ? per10gProtein(p) : perServing(p);
              const isBest = value !== null && Math.abs(value - best) < 0.01;
              return (
                <tr key={p.id} className={isBest ? "bg-gold-soft/60" : ""}>
                  <td><Link href={`/shop/${p.id}`} className="font-semibold text-forest hover:underline">{p.name}</Link><div className="text-xs text-ink-muted">{p.brandName}{isBest && " · best value"}</div></td>
                  <td className="tabular">{inr(p.price)}</td>
                  <td className="tabular">{p.servings}</td>
                  <td className="tabular">{inr(perServing(p))}</td>
                  {isProtein && <><td className="tabular">{p.proteinPerServing ?? "–"} g</td><td className="tabular font-semibold">{value ? inr(value) : "–"}</td></>}
                  <td>{p.labTested ? <span className="pill bg-forest-50 text-forest">Yes</span> : <span className="text-ink-muted">Not yet</span>}</td>
                  <td className="text-xs text-ink-muted">{p.fssaiNo}</td>
                  <td>
                    <form action={addToCart}>
                      <input type="hidden" name="productId" value={p.id} />
                      <button className="btn-primary btn-sm">Add</button>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Page>
  );
}

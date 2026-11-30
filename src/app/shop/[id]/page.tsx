import Link from "next/link";
import { notFound } from "next/navigation";
import { listProducts, per10gProtein, perServing } from "@/lib/catalog";
import { CATEGORIES, inr } from "@/lib/util";
import { Page, ProductTile } from "@/components/ui";
import { addToCart } from "@/app/actions/client";

export default async function ProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ via?: string }> }) {
  const { id } = await params;
  const { via } = await searchParams;
  const [p] = await listProducts({ ids: [Number(id) || 0] });
  if (!p) notFound();
  const p10 = per10gProtein(p);

  return (
    <Page>
      <div className="grid gap-8 md:grid-cols-2">
        <div className="relative">
          <ProductTile name={p.name} category={p.category} />
          {p.featured && <span className="pill absolute left-3 top-3 bg-gold text-forest">Featured brand</span>}
        </div>
        <div>
          <Link href={`/shop?category=${p.category}`} className="eyebrow">{CATEGORIES[p.category] ?? p.category}</Link>
          <h1 className="h1 mt-2">{p.name}</h1>
          <p className="mt-1 text-ink-muted">by {p.brandName}</p>
          <p className="mt-4">{p.description}</p>
          <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
            <div className="card p-3"><dt className="text-ink-muted">Price</dt><dd className="tabular text-lg font-bold text-forest">{inr(p.price)}</dd></div>
            <div className="card p-3"><dt className="text-ink-muted">Per serving ({p.servingSize})</dt><dd className="tabular text-lg font-bold text-forest">{inr(perServing(p))}</dd></div>
            {p.proteinPerServing && <div className="card p-3"><dt className="text-ink-muted">Protein / serving</dt><dd className="tabular text-lg font-bold text-forest">{p.proteinPerServing} g</dd></div>}
            {p10 && <div className="card p-3"><dt className="text-ink-muted">₹ per 10 g protein</dt><dd className="tabular text-lg font-bold text-forest">{inr(p10)}</dd></div>}
          </dl>
          <div className="mt-4 rounded-xl border border-line bg-white p-4 text-sm">
            <p><b>FSSAI licence:</b> {p.fssaiNo}</p>
            <p className="mt-1"><b>Lab test:</b> {p.labTested ? p.labReport : "No third-party batch test uploaded yet."}</p>
            {p.fulfilment === "affiliate" && <p className="mt-1"><b>Fulfilment:</b> shipped by our retail partner.</p>}
          </div>
          <form action={addToCart} className="mt-6 flex gap-3">
            <input type="hidden" name="productId" value={p.id} />
            {via && <input type="hidden" name="proId" value={via} />}
            <button className="btn-primary">Add to cart</button>
            <Link href={`/shop/compare?category=${p.category}`} className="btn-ghost">Compare brands</Link>
          </form>
        </div>
      </div>
    </Page>
  );
}

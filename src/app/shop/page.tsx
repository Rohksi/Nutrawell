import Link from "next/link";
import { listProducts, perServing } from "@/lib/catalog";
import { CATEGORIES, inr } from "@/lib/util";
import { Page, PageTitle, ProductTile } from "@/components/ui";

export const metadata = { title: "Shop" };

export default async function Shop({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const cat = category && CATEGORIES[category] ? category : undefined;
  const products = await listProducts({ category: cat });

  return (
    <Page>
      <PageTitle
        eyebrow="Verified supplements"
        title={cat ? CATEGORIES[cat] : "Shop supplements experts prescribe"}
        sub="Every brand is FSSAI-licensed. Lab-tested products show their batch result."
        action={cat && <Link href={`/shop/compare?category=${cat}`} className="btn-primary">Compare {CATEGORIES[cat].toLowerCase()}</Link>}
      />
      <div className="mb-6 flex flex-wrap gap-2">
        <Link href="/shop" className={`pill px-3 py-1.5 ${!cat ? "bg-forest text-cream" : "bg-white text-ink border border-line"}`}>All</Link>
        {Object.entries(CATEGORIES).map(([k, v]) => (
          <Link key={k} href={`/shop?category=${k}`} className={`pill px-3 py-1.5 ${cat === k ? "bg-forest text-cream" : "border border-line bg-white text-ink"}`}>{v}</Link>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {products.map((p) => (
          <Link key={p.id} href={`/shop/${p.id}`} className="card flex flex-col p-3 transition hover:border-sage">
            <div className="relative">
              <ProductTile name={p.name} category={p.category} />
              {p.featured && <span className="pill absolute left-2 top-2 bg-gold text-forest">Featured</span>}
            </div>
            <p className="mt-3 text-xs text-ink-muted">{p.brandName}</p>
            <p className="flex-1 text-sm font-semibold leading-snug">{p.name}</p>
            <div className="mt-2 flex items-center gap-1.5">
              {p.labTested && <span className="pill bg-forest-50 text-forest">Lab-tested</span>}
              {p.fulfilment === "affiliate" && <span className="pill bg-cream text-ink-muted">Partner</span>}
            </div>
            <p className="mt-2 font-bold text-forest">{inr(p.price)} <span className="text-xs font-normal text-ink-muted">· {inr(perServing(p))}/serving</span></p>
          </Link>
        ))}
      </div>
    </Page>
  );
}

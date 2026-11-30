import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq, gt, sql } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { Avatar, ProductTile } from "@/components/ui";
import { compactNumber, inr } from "@/lib/util";
import { RememberCreator } from "./RememberCreator";

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  return { title: `@${handle}` };
}

// The page creators put in their Instagram bio.
export default async function CreatorPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const db = await getDb();
  const [pro] = await db.select().from(t.professionals).where(eq(t.professionals.handle, handle));
  if (!pro || !pro.verified) notFound();

  const picks = await db
    .select({ id: t.products.id, name: t.products.name, category: t.products.category, price: t.products.price, note: t.picks.note })
    .from(t.picks)
    .innerJoin(t.products, eq(t.picks.productId, t.products.id))
    .where(and(eq(t.picks.proId, pro.id), eq(t.products.approved, true)));
  const [{ open }] = await db.select({ open: sql<number>`count(*)::int` }).from(t.slots).where(and(eq(t.slots.proId, pro.id), eq(t.slots.booked, false), gt(t.slots.startsAt, new Date())));
  const [{ done }] = await db.select({ done: sql<number>`count(*)::int` }).from(t.bookings).where(and(eq(t.bookings.proId, pro.id), eq(t.bookings.status, "completed")));

  return (
    <main className="mx-auto max-w-md px-4 pb-16 pt-8">
      <RememberCreator handle={pro.handle} />
      <div className="card p-6 text-center">
        <div className="flex justify-center"><Avatar name={pro.displayName} size={84} /></div>
        <h1 className="mt-4 font-display text-2xl font-semibold text-forest">{pro.displayName}</h1>
        <p className="text-sm text-ink-muted">{pro.title}{pro.instagram && <> · @{pro.instagram}</>}</p>
        <span className="pill mt-2 bg-forest-50 text-forest">✓ Verified on Nutrawell</span>
        <p className="mt-4 text-sm">{pro.bio}</p>
        <div className="mt-5 grid grid-cols-3 border-y border-line py-3 text-xs text-ink-muted">
          <div><b className="tabular block text-base text-ink">{compactNumber(pro.followers)}</b>followers</div>
          <div><b className="tabular block text-base text-ink">{Number(done)}</b>consults done</div>
          <div><b className="tabular block text-base text-ink">{Number(open)}</b>open slots</div>
        </div>
        <div className="mt-5 grid gap-2.5 text-left">
          <Link href={`/book/${pro.handle}`} className="flex items-center justify-between rounded-2xl bg-forest px-5 py-4 font-semibold text-cream">
            <span>Book a consultation</span><span>{inr(pro.consultPrice)} →</span>
          </Link>
          <a href="#picks" className="flex items-center justify-between rounded-2xl bg-forest-50 px-5 py-4 font-semibold text-forest">
            <span>Shop my verified picks</span><span>↓</span>
          </a>
          <Link href="/me/track" className="flex items-center justify-between rounded-2xl bg-forest-50 px-5 py-4 font-semibold text-forest">
            <span>Track meals &amp; workouts with me</span><span>→</span>
          </Link>
        </div>
      </div>

      <section id="picks" className="mt-8">
        <h2 className="h2 mb-3">My picks</h2>
        {picks.length === 0 ? <p className="text-sm text-ink-muted">No picks yet.</p> : (
          <div className="grid grid-cols-2 gap-3">
            {picks.map((p) => (
              <Link key={p.id} href={`/shop/${p.id}?via=${pro.id}`} className="card p-3 hover:border-sage">
                <ProductTile name={p.name} category={p.category} />
                <p className="mt-2 text-sm font-semibold leading-snug">{p.name}</p>
                <p className="mt-0.5 text-xs text-ink-muted">“{p.note}”</p>
                <p className="mt-1 text-sm font-bold text-forest">{inr(p.price)}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
      <p className="mt-8 text-center text-xs text-ink-muted">Powered by <Link href="/" className="underline">Nutrawell</Link></p>
    </main>
  );
}

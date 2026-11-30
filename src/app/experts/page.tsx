import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { Avatar, Page, PageTitle } from "@/components/ui";
import { compactNumber, inr } from "@/lib/util";

export const metadata = { title: "Experts" };

export default async function Experts() {
  const db = await getDb();
  const pros = await db.select().from(t.professionals).where(eq(t.professionals.verified, true)).orderBy(desc(t.professionals.plan), desc(t.professionals.followers));
  return (
    <Page>
      <PageTitle eyebrow="Verified experts" title="Book a nutritionist or doctor" sub="Every expert's licence is checked before they can take paid consultations." />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {pros.map((p) => (
          <article key={p.id} className="card flex flex-col p-5">
            <div className="flex gap-4">
              <Avatar name={p.displayName} size={56} />
              <div className="min-w-0">
                <h2 className="font-semibold text-forest">{p.displayName}</h2>
                <p className="text-sm text-ink-muted">{p.title}</p>
                <span className="pill mt-1 bg-forest-50 text-forest">✓ Licence verified</span>
              </div>
            </div>
            <p className="mt-4 flex-1 text-sm">{p.bio}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {p.specialties.split(",").filter(Boolean).map((s) => <span key={s} className="pill bg-cream text-ink">{s.trim()}</span>)}
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
              <span className="text-sm"><b className="tabular">{compactNumber(p.followers)}</b> followers</span>
              <div className="flex gap-2">
                <Link href={`/c/${p.handle}`} className="btn-ghost btn-sm">Profile</Link>
                <Link href={`/book/${p.handle}`} className="btn-primary btn-sm">Book · {inr(p.consultPrice)}</Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </Page>
  );
}

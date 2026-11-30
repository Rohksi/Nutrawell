import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { getPro, requireUser } from "@/lib/auth";
import { earningsFor } from "@/lib/pro-data";
import { listProducts } from "@/lib/catalog";
import { fmtDate, FEES, inr } from "@/lib/util";
import { Card, Empty, Page, PageTitle, Stat } from "@/components/ui";
import { togglePick, updateProProfile } from "@/app/actions/pro";

export const metadata = { title: "Earnings" };

export default async function Earnings() {
  const user = await requireUser("pro", "/pro/earnings");
  const pro = await getPro(user.id);
  if (!pro) redirect("/pro/onboarding");
  const e = await earningsFor(pro.id);
  const db = await getDb();
  const picks = new Set((await db.select().from(t.picks).where(eq(t.picks.proId, pro.id))).map((p) => p.productId));
  const products = await listProducts();

  return (
    <Page>
      <PageTitle eyebrow="Earnings" title={inr(e.total)} sub="Paid out every Friday to your registered bank account." />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Consultations" value={inr(e.consult)} hint={`after ${FEES.consultTakeRate * 100}% platform fee`} />
        <Stat label="Product commissions" value={inr(e.product)} hint={`${FEES.creatorProductCommission * 100}% of prescribed sales`} />
        <Stat label="Referral rewards" value={inr(e.referral)} hint={e.pendingReferrals ? `${e.pendingReferrals} pending` : `code ${pro.referralCode}`} />
        <Stat label="Lines" value={e.lines.length} />
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Ledger">
          {e.lines.length === 0 ? <Empty title="No earnings yet" /> : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Date</th><th>Type</th><th>Detail</th><th className="text-right">Amount</th></tr></thead>
                <tbody>{e.lines.map((l, i) => <tr key={i}><td className="whitespace-nowrap">{fmtDate(l.at)}</td><td>{l.kind}</td><td className="text-ink-muted">{l.detail}</td><td className="tabular text-right font-semibold">{inr(l.amount)}</td></tr>)}</tbody>
              </table>
            </div>
          )}
        </Card>
        <div className="grid content-start gap-5">
          <Card title="Profile & price">
            <form action={updateProProfile} className="space-y-3">
              <div><label className="label" htmlFor="e-price">Consult price (₹)</label><input id="e-price" name="consultPrice" type="number" min={100} defaultValue={pro.consultPrice} className="input" /></div>
              <div><label className="label" htmlFor="e-spec">Specialties</label><input id="e-spec" name="specialties" defaultValue={pro.specialties} className="input" /></div>
              <div><label className="label" htmlFor="e-bio">Bio</label><textarea id="e-bio" name="bio" rows={3} defaultValue={pro.bio} className="input" /></div>
              <button className="btn-primary btn-sm">Save</button>
            </form>
          </Card>
          <Card title="Picks on your bio-link page">
            <ul className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
              {products.map((p) => (
                <li key={p.id}>
                  <form action={togglePick} className="flex items-center justify-between gap-2 text-sm">
                    <input type="hidden" name="productId" value={p.id} />
                    <span className="min-w-0 truncate">{p.name}</span>
                    <button className={`btn-sm ${picks.has(p.id) ? "btn-primary" : "btn-ghost"}`}>{picks.has(p.id) ? "Picked" : "Pick"}</button>
                  </form>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </Page>
  );
}

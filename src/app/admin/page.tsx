import { desc, eq, inArray, sql } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { FEES, fmtDate, inr } from "@/lib/util";
import { Card, Page, PageTitle, Stat, StatusPill } from "@/components/ui";
import { advanceOrder } from "@/app/actions/admin";

export const metadata = { title: "Admin" };

export default async function Admin() {
  await requireUser("admin", "/admin");
  const db = await getDb();
  const paidBookings = await db.select().from(t.bookings).where(inArray(t.bookings.status, ["confirmed", "completed"]));
  const items = await db.select({ i: t.orderItems }).from(t.orderItems).innerJoin(t.orders, eq(t.orderItems.orderId, t.orders.id)).where(inArray(t.orders.status, ["paid", "shipped", "delivered"]));
  const pays = await db.select({ purpose: t.payments.purpose, sum: sql<number>`coalesce(sum(${t.payments.amount}),0)::int` }).from(t.payments).where(eq(t.payments.status, "paid")).groupBy(t.payments.purpose);
  const paid = (p: string) => Number(pays.find((x) => x.purpose === p)?.sum ?? 0);

  const consultFees = paidBookings.reduce((s, b) => s + b.platformFee, 0);
  const supplier = items.filter((r) => r.i.fulfilment === "supplier");
  const productMargin = supplier.reduce((s, r) => s + (r.i.price - r.i.supplierCost) * r.i.qty, 0);
  const affiliate = items.filter((r) => r.i.fulfilment === "affiliate").reduce((s, r) => s + Math.round(r.i.price * r.i.qty * FEES.affiliateCommission), 0);
  const creatorCommission = items.filter((r) => r.i.proId).reduce((s, r) => s + Math.round(r.i.price * r.i.qty * FEES.creatorProductCommission), 0);
  const streams: [string, number, string][] = [
    ["Product margin", productMargin, "selling price − supplier price"],
    ["Brand shelf fees", paid("shelf"), `${inr(FEES.shelfPrice)} per brand / 30 days`],
    ["Consultation fees", consultFees, `${FEES.consultTakeRate * 100}% of each consult`],
    ["Affiliate commission", affiliate, `${FEES.affiliateCommission * 100}% of partner-shipped items`],
    ["Premium subscriptions", paid("premium"), `${inr(FEES.premiumPrice)} / month`],
    ["Professional plans", paid("pro_plan"), `${inr(FEES.proPlanPrice)} / month`],
  ];
  const revenue = streams.reduce((s, x) => s + x[1], 0);
  const gmv = items.reduce((s, r) => s + r.i.price * r.i.qty, 0) + paidBookings.reduce((s, b) => s + b.price, 0);
  const [{ users }] = await db.select({ users: sql<number>`count(*)::int` }).from(t.users).where(eq(t.users.role, "client"));
  const orders = await db.select({ o: t.orders, name: t.users.name }).from(t.orders).innerJoin(t.users, eq(t.orders.userId, t.users.id)).where(inArray(t.orders.status, ["paid", "shipped"])).orderBy(desc(t.orders.createdAt)).limit(10);

  return (
    <Page>
      <PageTitle eyebrow="Admin" title="Platform overview" />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Nutrawell revenue" value={inr(revenue)} dark />
        <Stat label="Gross transaction value" value={inr(gmv)} hint="consults + products" />
        <Stat label="Creator commissions owed" value={inr(creatorCommission)} hint="cost line" />
        <Stat label="Clients" value={Number(users)} />
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card title="Revenue by stream">
          <ul className="space-y-3">
            {streams.map(([name, v, how]) => (
              <li key={name}>
                <div className="flex justify-between text-sm"><span><b>{name}</b> <span className="text-ink-muted">· {how}</span></span><span className="tabular font-semibold">{inr(v)}</span></div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-forest-50"><div className="h-full rounded-full bg-sage" style={{ width: `${revenue ? (v / revenue) * 100 : 0}%` }} /></div>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Orders to fulfil">
          {orders.length === 0 ? <p className="text-sm text-ink-muted">Nothing waiting.</p> : (
            <ul className="divide-y divide-line">
              {orders.map(({ o, name }) => (
                <li key={o.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span><b>#{o.id}</b> {name} · {inr(o.total)}<span className="block text-xs text-ink-muted">{fmtDate(o.createdAt)}</span></span>
                  <span className="flex items-center gap-2"><StatusPill status={o.status} />
                    <form action={advanceOrder}><input type="hidden" name="id" value={o.id} /><button className="btn-ghost btn-sm">Mark {o.status === "paid" ? "shipped" : "delivered"}</button></form>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </Page>
  );
}

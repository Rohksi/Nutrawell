import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { fmtDate, inr } from "@/lib/util";
import { Card, Notice, Page, PageTitle, StatusPill } from "@/components/ui";
import { requestOrderRefund } from "@/app/actions/client";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser("client", `/me/orders/${id}`);
  const db = await getDb();
  const [o] = await db.select().from(t.orders).where(and(eq(t.orders.id, Number(id) || 0), eq(t.orders.userId, user.id)));
  if (!o) redirect("/me/orders");
  const items = await db.select({ i: t.orderItems, name: t.products.name }).from(t.orderItems).innerJoin(t.products, eq(t.orderItems.productId, t.products.id)).where(eq(t.orderItems.orderId, o.id));
  const steps = ["paid", "shipped", "delivered"];
  const at = steps.indexOf(o.status);

  return (
    <Page narrow>
      <PageTitle eyebrow={fmtDate(o.createdAt)} title={`Order #${o.id}`} action={<StatusPill status={o.status} />} />
      {o.status === "paid" && <Notice tone="ok">Payment received. Your supplier is packing the order.</Notice>}
      {o.status === "refund_requested" && <Notice tone="warn">Refund requested. Support will reply within 2 working days.</Notice>}
      {at >= 0 && (
        <ol className="mb-6 grid grid-cols-3 gap-2 text-center text-sm">
          {steps.map((s, i) => <li key={s} className={`rounded-xl px-2 py-2 font-semibold capitalize ${i <= at ? "bg-forest text-cream" : "bg-white text-ink-muted border border-line"}`}>{s}</li>)}
        </ol>
      )}
      <Card>
        <ul className="divide-y divide-line">
          {items.map(({ i, name }) => (
            <li key={i.id} className="flex justify-between gap-3 py-2.5 text-sm">
              <span>{name} × {i.qty}{i.fulfilment === "affiliate" && <span className="pill ml-2 bg-cream text-ink-muted">Partner shipped</span>}</span>
              <span className="tabular font-semibold">{inr(i.price * i.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between border-t border-line pt-3 font-bold"><span>Total</span><span className="tabular">{inr(o.total)}</span></div>
        <p className="mt-3 text-sm text-ink-muted">Deliver to: {o.address}</p>
      </Card>
      {at >= 0 && (
        <Card title="Problem with this order?" className="mt-5">
          <form action={requestOrderRefund} className="space-y-2">
            <input type="hidden" name="orderId" value={o.id} />
            <textarea name="reason" rows={2} required className="input" placeholder="Tell us what went wrong" />
            <button className="btn-ghost">Request a refund</button>
          </form>
        </Card>
      )}
    </Page>
  );
}

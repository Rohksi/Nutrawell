import { desc, eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { fmtDate, inr } from "@/lib/util";
import { Card, Empty, Page, PageTitle, StatusPill } from "@/components/ui";
import { decideRefund, replyTicket } from "@/app/actions/admin";

export const metadata = { title: "Support & refunds" };

export default async function AdminSupport() {
  await requireUser("admin", "/admin/support");
  const db = await getDb();
  const bookingRefunds = await db.select({ b: t.bookings, name: t.users.name }).from(t.bookings).innerJoin(t.users, eq(t.bookings.clientId, t.users.id)).where(eq(t.bookings.status, "refund_requested"));
  const orderRefunds = await db.select({ o: t.orders, name: t.users.name }).from(t.orders).innerJoin(t.users, eq(t.orders.userId, t.users.id)).where(eq(t.orders.status, "refund_requested"));
  const tickets = await db.select({ tk: t.tickets, name: t.users.name, phone: t.users.phone }).from(t.tickets).innerJoin(t.users, eq(t.tickets.userId, t.users.id)).orderBy(desc(t.tickets.createdAt)).limit(50);
  const refunds = [
    ...bookingRefunds.map(({ b, name }) => ({ kind: "booking", refId: b.id, who: name, what: `Consult #${b.id}`, amount: b.price })),
    ...orderRefunds.map(({ o, name }) => ({ kind: "order", refId: o.id, who: name, what: `Order #${o.id}`, amount: o.total })),
  ];
  return (
    <Page>
      <PageTitle eyebrow="Customer support" title="Refunds and tickets" />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <Card title={`Refund requests (${refunds.length})`}>
          {refunds.length === 0 ? <Empty title="No refunds waiting" /> : refunds.map((r) => (
            <div key={`${r.kind}-${r.refId}`} className="mb-3 rounded-xl border border-line p-3 text-sm">
              <p className="font-semibold">{r.what} · {inr(r.amount)}</p><p className="text-ink-muted">{r.who}</p>
              <form action={decideRefund} className="mt-2 flex gap-2">
                <input type="hidden" name="kind" value={r.kind} /><input type="hidden" name="refId" value={r.refId} />
                <button name="decision" value="approve" className="btn-primary btn-sm">Refund</button>
                <button name="decision" value="reject" className="btn-ghost btn-sm">Decline</button>
              </form>
            </div>
          ))}
        </Card>
        <Card title="Tickets">
          {tickets.length === 0 ? <Empty title="No tickets" /> : tickets.map(({ tk, name, phone }) => (
            <div key={tk.id} className="mb-3 rounded-xl border border-line p-3 text-sm">
              <div className="flex items-center justify-between gap-2"><p className="font-semibold">{tk.subject}</p><StatusPill status={tk.status} /></div>
              <p className="text-ink-muted">{name || phone} · {fmtDate(tk.createdAt)}</p>
              <p className="mt-1">{tk.body}</p>
              {tk.status === "open" ? (
                <form action={replyTicket} className="mt-2 flex gap-2">
                  <input type="hidden" name="id" value={tk.id} />
                  <label className="sr-only" htmlFor={`r-${tk.id}`}>Reply</label>
                  <input id={`r-${tk.id}`} name="reply" required className="input" placeholder="Reply and resolve" />
                  <button className="btn-primary btn-sm">Send</button>
                </form>
              ) : <p className="mt-2 rounded-lg bg-forest-50 p-2"><b>Reply:</b> {tk.reply}</p>}
            </div>
          ))}
        </Card>
      </div>
    </Page>
  );
}

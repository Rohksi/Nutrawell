import { desc, eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { fmtDate } from "@/lib/util";
import { Card, Empty, Page, PageTitle, StatusPill } from "@/components/ui";
import { createTicket } from "@/app/actions/client";

export const metadata = { title: "Support" };

export default async function Support() {
  const user = await requireUser(undefined, "/me/support");
  const db = await getDb();
  const tickets = await db.select().from(t.tickets).where(eq(t.tickets.userId, user.id)).orderBy(desc(t.tickets.createdAt));
  return (
    <Page narrow>
      <PageTitle eyebrow="Support" title="Help with bookings, orders and refunds" sub="We reply within one working day." />
      <Card title="New request" className="mb-6">
        <form action={createTicket} className="space-y-3">
          <div><label className="label" htmlFor="s-sub">Subject</label><input id="s-sub" name="subject" required className="input" /></div>
          <div><label className="label" htmlFor="s-body">What happened?</label><textarea id="s-body" name="body" rows={4} required className="input" /></div>
          <button className="btn-primary">Send to support</button>
        </form>
      </Card>
      <h2 className="h2 mb-3">Your requests</h2>
      {tickets.length === 0 ? <Empty title="No requests yet" /> : (
        <ul className="space-y-3">
          {tickets.map((tk) => (
            <li key={tk.id} className="card p-4">
              <div className="flex items-center justify-between gap-3"><p className="font-semibold">{tk.subject}</p><StatusPill status={tk.status} /></div>
              <p className="mt-1 text-sm text-ink-muted">{fmtDate(tk.createdAt)}</p>
              <p className="mt-2 text-sm">{tk.body}</p>
              {tk.reply && <p className="mt-3 rounded-xl bg-forest-50 p-3 text-sm"><b className="text-forest">Nutrawell support:</b> {tk.reply}</p>}
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}

import Link from "next/link";
import { and, desc, eq, ne } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { fmtDate, inr } from "@/lib/util";
import { Empty, Page, PageTitle, StatusPill } from "@/components/ui";

export const metadata = { title: "Orders" };

export default async function Orders() {
  const user = await requireUser("client", "/me/orders");
  const db = await getDb();
  const orders = await db.select().from(t.orders).where(and(eq(t.orders.userId, user.id), ne(t.orders.status, "pending_payment"))).orderBy(desc(t.orders.createdAt));
  return (
    <Page narrow>
      <PageTitle eyebrow="Orders" title="Your orders" />
      {orders.length === 0 ? <Empty title="No orders yet"><Link href="/shop" className="underline">Visit the shop</Link></Empty> : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link key={o.id} href={`/me/orders/${o.id}`} className="card flex items-center justify-between p-4 hover:border-sage">
              <div><p className="font-semibold text-forest">Order #{o.id}</p><p className="text-sm text-ink-muted">{fmtDate(o.createdAt)} · {inr(o.total)}</p></div>
              <StatusPill status={o.status} />
            </Link>
          ))}
        </div>
      )}
    </Page>
  );
}

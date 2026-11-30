import Link from "next/link";
import { desc, eq, and, ne } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { fmtDateTime, inr } from "@/lib/util";
import { Avatar, Empty, Page, PageTitle, StatusPill } from "@/components/ui";

export const metadata = { title: "Consultations" };

export default async function Bookings() {
  const user = await requireUser("client", "/me/bookings");
  const db = await getDb();
  const rows = await db
    .select({ b: t.bookings, pro: t.professionals })
    .from(t.bookings)
    .innerJoin(t.professionals, eq(t.bookings.proId, t.professionals.id))
    .where(and(eq(t.bookings.clientId, user.id), ne(t.bookings.status, "cancelled")))
    .orderBy(desc(t.bookings.startsAt));
  return (
    <Page narrow>
      <PageTitle eyebrow="Consultations" title="Your consults" action={<Link href="/experts" className="btn-primary">Book a consult</Link>} />
      {rows.length === 0 ? <Empty title="No consultations yet"><Link href="/experts" className="underline">Browse verified experts</Link></Empty> : (
        <div className="space-y-3">
          {rows.map(({ b, pro }) => (
            <Link key={b.id} href={`/me/bookings/${b.id}`} className="card flex items-center gap-4 p-4 hover:border-sage">
              <Avatar name={pro.displayName} size={44} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-forest">{pro.displayName}</p>
                <p className="text-sm text-ink-muted">{fmtDateTime(b.startsAt)} · {b.mode === "call" ? "Video call" : "Chat"} · {inr(b.price)}</p>
              </div>
              <StatusPill status={b.status} />
            </Link>
          ))}
        </div>
      )}
    </Page>
  );
}

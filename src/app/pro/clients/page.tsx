import Link from "next/link";
import { redirect } from "next/navigation";
import { inArray } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { getPro, requireUser } from "@/lib/auth";
import { clientIdsFor } from "@/lib/pro-data";
import { fmtDate } from "@/lib/util";
import { Avatar, Empty, Page, PageTitle } from "@/components/ui";

export const metadata = { title: "Clients" };

export default async function Clients() {
  const user = await requireUser("pro", "/pro/clients");
  const pro = await getPro(user.id);
  if (!pro) redirect("/pro/onboarding");
  const ids = await clientIdsFor(pro.id);
  const db = await getDb();
  const clients = ids.length ? await db.select().from(t.users).where(inArray(t.users.id, ids)) : [];
  return (
    <Page narrow>
      <PageTitle eyebrow="Clients" title="People you've consulted" sub="Open a client to see their full health record, progress and prescriptions." />
      {clients.length === 0 ? <Empty title="No clients yet">They appear here after their first paid consult.</Empty> : (
        <div className="space-y-3">
          {clients.map((c) => (
            <Link key={c.id} href={`/pro/clients/${c.id}`} className="card flex items-center gap-4 p-4 hover:border-sage">
              <Avatar name={c.name || "Client"} size={44} />
              <div className="flex-1"><p className="font-semibold text-forest">{c.name || "Client"}</p><p className="text-sm text-ink-muted">{c.goal || "No goal set"} · since {fmtDate(c.createdAt)}</p></div>
              {c.referredByProId === pro.id && <span className="pill bg-gold-soft text-gold-deep">Via your bio link</span>}
            </Link>
          ))}
        </div>
      )}
    </Page>
  );
}

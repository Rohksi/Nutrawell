import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { and, asc, eq, gt, inArray } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { getPro, requireUser } from "@/lib/auth";
import { clientIdsFor, earningsFor, upcomingCount } from "@/lib/pro-data";
import { fmtDate, fmtDateTime, FEES, inr } from "@/lib/util";
import { Card, Empty, Notice, Page, PageTitle, Stat, StatusPill } from "@/components/ui";
import { buyProPlan } from "@/app/actions/pro";

export const metadata = { title: "Dashboard" };

export default async function ProHome({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const { plan } = await searchParams;
  const user = await requireUser("pro", "/pro");
  const pro = await getPro(user.id);
  if (!pro) redirect("/pro/onboarding");
  const db = await getDb();
  const bookings = await db
    .select({ b: t.bookings, client: t.users.name })
    .from(t.bookings)
    .innerJoin(t.users, eq(t.bookings.clientId, t.users.id))
    .where(and(eq(t.bookings.proId, pro.id), inArray(t.bookings.status, ["confirmed", "refund_requested"]), gt(t.bookings.startsAt, new Date(Date.now() - 2 * 3600_000))))
    .orderBy(asc(t.bookings.startsAt))
    .limit(10);
  const earnings = await earningsFor(pro.id);
  const clients = await clientIdsFor(pro.id);
  const upcoming = await upcomingCount(pro.id);
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const planActive = pro.plan === "pro" && pro.planUntil && pro.planUntil > new Date();

  return (
    <Page>
      <PageTitle eyebrow={pro.title} title={pro.displayName} action={<Link href={`/c/${pro.handle}`} className="btn-ghost">View my bio-link page</Link>} />
      {!pro.verified && <Notice tone="warn">Your licence ({pro.licenseNo}) is being verified. Your bio-link page and bookings go live once it's approved.</Notice>}
      {plan && <Notice tone="ok">Professional plan active. You're now listed first on the experts page.</Notice>}

      <div className="mb-6 rounded-2xl bg-forest p-5 text-cream">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">Your bio link</p>
        <p className="mt-1 break-all font-display text-xl">{origin}/c/{pro.handle}</p>
        <p className="mt-1 text-sm text-cream/75">Put this in your Instagram bio. Followers who sign up through it are credited to you.</p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total earned" value={inr(earnings.total)} dark />
        <Stat label="From consults" value={inr(earnings.consult)} hint="you keep 90%" />
        <Stat label="Product commissions" value={inr(earnings.product)} hint="5% of prescribed sales" />
        <Stat label="Clients" value={clients.length} hint={`${upcoming} upcoming consult${upcoming === 1 ? "" : "s"}`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card title="Upcoming consults" action={<Link href="/pro/availability" className="btn-ghost btn-sm">Add slots</Link>}>
          {bookings.length === 0 ? <Empty title="No consults booked yet">Add availability and share your bio link.</Empty> : (
            <ul className="divide-y divide-line">
              {bookings.map(({ b, client }) => (
                <li key={b.id}>
                  <Link href={`/pro/bookings/${b.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-sage">
                    <span><b>{client || "Client"}</b><span className="block text-sm text-ink-muted">{fmtDateTime(b.startsAt)} · {b.mode === "call" ? "Video call" : "Chat"}</span></span>
                    <StatusPill status={b.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <div className="grid content-start gap-5">
          <Card title="Professional plan">
            {planActive ? (
              <p className="text-sm">Active until <b>{fmtDate(pro.planUntil!)}</b>. You're listed first and get the full client CRM.</p>
            ) : (
              <>
                <p className="text-sm text-ink-muted">Priority listing on the experts page and full CRM tools for {inr(FEES.proPlanPrice)}/month.</p>
                <form action={buyProPlan}><button className="btn-primary btn-sm mt-3">Upgrade</button></form>
              </>
            )}
          </Card>
          <Card title="Invite a colleague">
            <p className="text-sm">Share code <b className="tabular tracking-wider text-forest">{pro.referralCode}</b>. You earn {inr(FEES.referralReward)} when they complete their first consult.</p>
          </Card>
        </div>
      </div>
    </Page>
  );
}

import Link from "next/link";
import { and, asc, desc, eq, gt, inArray } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { prescriptionsFor } from "@/lib/record";
import { fmtDateTime, isPremium, todayIST } from "@/lib/util";
import { Card, Empty, Page, PageTitle, Stat } from "@/components/ui";
import { Ring } from "@/components/Charts";

export const metadata = { title: "Today" };

export default async function Today() {
  const user = await requireUser("client", "/me");
  const db = await getDb();
  const today = todayIST();
  const meals = await db.select().from(t.meals).where(and(eq(t.meals.userId, user.id), eq(t.meals.day, today))).orderBy(asc(t.meals.createdAt));
  const workouts = await db.select().from(t.workouts).where(and(eq(t.workouts.userId, user.id), eq(t.workouts.day, today)));
  const [next] = await db
    .select({ b: t.bookings, proName: t.professionals.displayName })
    .from(t.bookings)
    .innerJoin(t.professionals, eq(t.bookings.proId, t.professionals.id))
    .where(and(eq(t.bookings.clientId, user.id), inArray(t.bookings.status, ["confirmed"]), gt(t.bookings.startsAt, new Date(Date.now() - 3600_000))))
    .orderBy(asc(t.bookings.startsAt))
    .limit(1);
  const [rx] = await prescriptionsFor({ clientId: user.id });
  const [lastW] = await db.select().from(t.weights).where(eq(t.weights.userId, user.id)).orderBy(desc(t.weights.day)).limit(1);
  const kcal = meals.reduce((s, m) => s + m.calories, 0);
  const protein = meals.reduce((s, m) => s + m.protein, 0);
  const burned = workouts.reduce((s, w) => s + w.caloriesBurned, 0);
  const premium = isPremium(user);

  return (
    <Page>
      <PageTitle eyebrow="Today" title={`Hi ${user.name.split(" ")[0] || "there"}`} sub={user.goal ? `Goal: ${user.goal}` : <Link href="/me/record" className="underline">Set your goal and daily targets</Link>} action={<Link href="/me/track" className="btn-primary">Log a meal</Link>} />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Today's progress">
          <div className="flex flex-wrap items-center justify-around gap-6">
            <Ring value={kcal} target={user.targetCalories} label="kcal" />
            <Ring value={protein} target={user.targetProtein} label="g protein" color="#D6AD60" />
            <div className="grid gap-3">
              <Stat label="Burned" value={`${burned} kcal`} hint={`${workouts.length} workout${workouts.length === 1 ? "" : "s"}`} />
              <Stat label="Weight" value={lastW ? `${lastW.kg} kg` : "–"} hint={lastW ? `logged ${lastW.day}` : "not logged"} />
            </div>
          </div>
          <div className="mt-5 border-t border-line pt-4">
            {meals.length === 0 ? <Empty title="Nothing logged yet today">Snap a photo or add a meal on the Track page.</Empty> : (
              <ul className="divide-y divide-line text-sm">
                {meals.map((m) => (
                  <li key={m.id} className="flex justify-between py-2"><span>{m.name}{m.source === "ai" && <span className="pill ml-2 bg-gold-soft text-gold-deep">AI</span>}</span><span className="tabular text-ink-muted">{m.calories} kcal · {Math.round(m.protein)} g</span></li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <div className="grid content-start gap-5">
          <Card title="Next consult">
            {next ? (
              <div>
                <p className="font-semibold text-forest">{next.proName}</p>
                <p className="text-sm text-ink-muted">{fmtDateTime(next.b.startsAt)} · {next.b.mode === "call" ? "Video call" : "Chat"}</p>
                <Link href={`/me/bookings/${next.b.id}`} className="btn-primary btn-sm mt-3">Open consult</Link>
              </div>
            ) : <Empty title="Nothing booked"><Link href="/experts" className="underline">Find an expert</Link></Empty>}
          </Card>
          {rx && (
            <Card title="Your prescription">
              <p className="text-sm text-ink-muted">From {rx.proName}</p>
              <ul className="mt-2 text-sm">{rx.items.map((i) => <li key={i.id}>• {i.label}</li>)}</ul>
              <Link href={`/me/rx/${rx.id}`} className="btn-gold btn-sm mt-3">Compare &amp; buy</Link>
            </Card>
          )}
          <div className={`rounded-2xl p-5 ${premium ? "bg-forest text-cream" : "card"}`}>
            <p className={`text-xs font-bold uppercase tracking-[0.14em] ${premium ? "text-gold" : "text-sage"}`}>Premium</p>
            <p className="mt-1 font-semibold">{premium ? `Active until ${user.premiumUntil!.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : "Photo calorie AI and priority booking"}</p>
            <Link href="/me/premium" className={`${premium ? "btn border border-cream/30 text-cream" : "btn-primary"} btn-sm mt-3`}>{premium ? "Manage" : "Upgrade for ₹199"}</Link>
          </div>
        </div>
      </div>
    </Page>
  );
}

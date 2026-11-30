import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { dailyTotals } from "@/lib/record";
import { fmtDate, isPremium, todayIST } from "@/lib/util";
import { Card, Empty, Page, PageTitle } from "@/components/ui";
import { CalorieBars, Ring } from "@/components/Charts";
import { deleteMeal, logMeal, logWeight, logWorkout } from "@/app/actions/client";
import { MealPhoto } from "./MealPhoto";

export const metadata = { title: "Track" };

export default async function Track({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser("client", "/me/track");
  const today = todayIST();
  const day = sp.day && /^\d{4}-\d{2}-\d{2}$/.test(sp.day) && sp.day <= today ? sp.day : today;
  const db = await getDb();
  const meals = await db.select().from(t.meals).where(and(eq(t.meals.userId, user.id), eq(t.meals.day, day))).orderBy(asc(t.meals.createdAt));
  const workouts = await db.select().from(t.workouts).where(and(eq(t.workouts.userId, user.id), eq(t.workouts.day, day)));
  const totals = await dailyTotals(user.id, 14);
  const kcal = meals.reduce((s, m) => s + m.calories, 0);
  const protein = meals.reduce((s, m) => s + m.protein, 0);
  const prev = new Date(new Date(day + "T12:00:00+05:30").getTime() - 86400000).toISOString().slice(0, 10);
  const next = new Date(new Date(day + "T12:00:00+05:30").getTime() + 86400000).toISOString().slice(0, 10);

  return (
    <Page>
      <PageTitle
        eyebrow="Track"
        title={day === today ? "Today's log" : fmtDate(day)}
        action={
          <div className="flex gap-2">
            <Link href={`/me/track?day=${prev}`} className="btn-ghost btn-sm">← Previous day</Link>
            {day !== today && <Link href={`/me/track?day=${next}`} className="btn-ghost btn-sm">Next day →</Link>}
          </div>
        }
      />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.3fr]">
        <div className="grid content-start gap-5">
          <Card title="Add a meal">
            <MealPhoto day={day} premium={isPremium(user)} />
            <form action={logMeal} className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4">
              <input type="hidden" name="day" value={day} />
              <p className="col-span-2 text-sm font-semibold">Or enter it yourself</p>
              <div className="col-span-2"><label className="label" htmlFor="m-name">Meal</label><input id="m-name" name="name" required className="input" placeholder="2 idli + sambar" /></div>
              <div><label className="label" htmlFor="m-kcal">Calories</label><input id="m-kcal" name="calories" type="number" min={0} required className="input" /></div>
              <div><label className="label" htmlFor="m-p">Protein (g)</label><input id="m-p" name="protein" type="number" min={0} step="0.1" className="input" /></div>
              <button className="btn-primary col-span-2">Add meal</button>
            </form>
          </Card>
          <Card title="Workout">
            <form action={logWorkout} className="grid grid-cols-2 gap-3">
              <input type="hidden" name="day" value={day} />
              <div><label className="label" htmlFor="w-type">Type</label>
                <select id="w-type" name="type" className="input">{["Strength", "Brisk walk", "Running", "Yoga", "Cycling", "Sports"].map((x) => <option key={x}>{x}</option>)}</select>
              </div>
              <div><label className="label" htmlFor="w-min">Minutes</label><input id="w-min" name="minutes" type="number" min={1} required className="input" /></div>
              <button className="btn-primary col-span-2">Log workout</button>
            </form>
            {workouts.length > 0 && <ul className="mt-3 space-y-1 text-sm">{workouts.map((w) => <li key={w.id} className="flex justify-between"><span>{w.type} · {w.minutes} min</span><span className="tabular text-ink-muted">{w.caloriesBurned} kcal</span></li>)}</ul>}
          </Card>
          <Card title="Weight">
            <form action={logWeight} className="flex gap-2">
              <label className="sr-only" htmlFor="kg">Weight in kg</label>
              <input id="kg" name="kg" type="number" step="0.1" min={20} max={300} required className="input" placeholder="74.9" />
              <button className="btn-primary">Save today's weight</button>
            </form>
          </Card>
        </div>

        <div className="grid content-start gap-5">
          <Card title="Totals">
            <div className="flex flex-wrap justify-around gap-4">
              <Ring value={kcal} target={user.targetCalories} label="kcal" />
              <Ring value={protein} target={user.targetProtein} label="g protein" color="#D6AD60" />
            </div>
            <div className="mt-4 border-t border-line pt-3">
              {meals.length === 0 ? <Empty title="No meals logged for this day" /> : (
                <ul className="divide-y divide-line text-sm">
                  {meals.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-3 py-2">
                      <span className="min-w-0">{m.name}{m.source === "ai" && <span className="pill ml-2 bg-gold-soft text-gold-deep">AI</span>}</span>
                      <span className="flex shrink-0 items-center gap-3">
                        <span className="tabular text-ink-muted">{m.calories} kcal · {Math.round(m.protein)} g</span>
                        <form action={deleteMeal}><input type="hidden" name="id" value={m.id} /><button className="text-xs text-ink-muted underline hover:text-red-700" aria-label={`Delete ${m.name}`}>Delete</button></form>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
          <Card title="Last 14 days">
            <CalorieBars days={totals} target={user.targetCalories} />
            <p className="mt-1 text-xs text-ink-muted">Gold bars went over your {user.targetCalories} kcal target. Change targets in your <Link href="/me/record" className="underline">health record</Link>.</p>
          </Card>
        </div>
      </div>
    </Page>
  );
}

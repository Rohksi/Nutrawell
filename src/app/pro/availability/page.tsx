import { redirect } from "next/navigation";
import { and, asc, eq, gt } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { getPro, requireUser } from "@/lib/auth";
import { dayOf, fmtDate, fmtTime, todayIST } from "@/lib/util";
import { Card, Empty, Page, PageTitle } from "@/components/ui";
import { addSlots, deleteSlot } from "@/app/actions/pro";

export const metadata = { title: "Availability" };

const TIMES = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:30", "15:00", "16:00", "17:00", "18:30", "20:00", "21:00"];

export default async function Availability() {
  const user = await requireUser("pro", "/pro/availability");
  const pro = await getPro(user.id);
  if (!pro) redirect("/pro/onboarding");
  const db = await getDb();
  const slots = await db.select().from(t.slots).where(and(eq(t.slots.proId, pro.id), gt(t.slots.startsAt, new Date()))).orderBy(asc(t.slots.startsAt));
  const byDay = new Map<string, typeof slots>();
  for (const s of slots) byDay.set(dayOf(s.startsAt), [...(byDay.get(dayOf(s.startsAt)) ?? []), s]);

  return (
    <Page>
      <PageTitle eyebrow="Availability" title="When clients can book you" sub="30-minute slots, in India time. Booked slots can't be removed." />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <Card title="Add slots">
          <form action={addSlots} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label" htmlFor="a-day">Starting</label><input id="a-day" name="day" type="date" min={todayIST()} defaultValue={todayIST(1)} required className="input" /></div>
              <div><label className="label" htmlFor="a-rep">For how many days</label><input id="a-rep" name="repeat" type="number" min={1} max={14} defaultValue={7} className="input" /></div>
            </div>
            <fieldset>
              <legend className="label">Times</legend>
              <div className="flex flex-wrap gap-2">
                {TIMES.map((tm) => (
                  <label key={tm} className="cursor-pointer">
                    <input type="checkbox" name="times" value={tm} className="peer sr-only" defaultChecked={["10:00", "18:30"].includes(tm)} />
                    <span className="block rounded-xl border border-line bg-white px-3 py-1.5 text-sm font-semibold peer-checked:border-forest peer-checked:bg-forest peer-checked:text-cream peer-focus-visible:ring-2 peer-focus-visible:ring-gold">{tm}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <button className="btn-primary w-full">Add slots</button>
          </form>
        </Card>
        <Card title="Upcoming slots">
          {byDay.size === 0 ? <Empty title="No upcoming slots" /> : (
            <div className="space-y-4">
              {[...byDay.entries()].map(([day, list]) => (
                <div key={day}>
                  <p className="mb-2 text-sm font-semibold">{fmtDate(day)}</p>
                  <div className="flex flex-wrap gap-2">
                    {list.map((s) => s.booked ? (
                      <span key={s.id} className="rounded-xl bg-forest px-3 py-1.5 text-sm font-semibold text-cream">{fmtTime(s.startsAt)} · booked</span>
                    ) : (
                      <form key={s.id} action={deleteSlot}>
                        <input type="hidden" name="id" value={s.id} />
                        <button className="rounded-xl border border-line bg-white px-3 py-1.5 text-sm font-semibold hover:border-red-300 hover:text-red-700" title="Remove slot">{fmtTime(s.startsAt)} ×</button>
                      </form>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </Page>
  );
}

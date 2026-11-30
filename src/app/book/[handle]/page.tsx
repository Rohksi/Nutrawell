import { notFound } from "next/navigation";
import { and, asc, eq, gt } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { getUser } from "@/lib/auth";
import { Avatar, Notice, Page } from "@/components/ui";
import { dayOf, fmtDate, fmtTime, inr } from "@/lib/util";
import { createBooking } from "@/app/actions/client";

export const metadata = { title: "Book a consultation" };

export default async function Book({ params, searchParams }: { params: Promise<{ handle: string }>; searchParams: Promise<{ error?: string }> }) {
  const { handle } = await params;
  const { error } = await searchParams;
  const db = await getDb();
  const [pro] = await db.select().from(t.professionals).where(and(eq(t.professionals.handle, handle), eq(t.professionals.verified, true)));
  if (!pro) notFound();
  const user = await getUser();
  const open = await db.select().from(t.slots).where(and(eq(t.slots.proId, pro.id), eq(t.slots.booked, false), gt(t.slots.startsAt, new Date()))).orderBy(asc(t.slots.startsAt)).limit(60);
  const byDay = new Map<string, typeof open>();
  for (const s of open) {
    const d = dayOf(s.startsAt);
    byDay.set(d, [...(byDay.get(d) ?? []), s]);
  }

  return (
    <Page narrow>
      <div className="mb-6 flex items-center gap-4">
        <Avatar name={pro.displayName} size={60} />
        <div>
          <p className="eyebrow">Book a consultation</p>
          <h1 className="h1">{pro.displayName}</h1>
          <p className="text-sm text-ink-muted">{pro.title} · 30 minutes · {inr(pro.consultPrice)}</p>
        </div>
      </div>
      {error === "slot" && <Notice tone="warn">That slot was just taken. Pick another one.</Notice>}
      {error === "role" && <Notice tone="warn">Consultations are booked from a client account. Log out and log in with your personal number.</Notice>}

      <form action={createBooking} className="space-y-6">
        <input type="hidden" name="handle" value={pro.handle} />
        <section className="card p-5">
          <h2 className="h2 mb-4">1. Pick a time (IST)</h2>
          {byDay.size === 0 ? <p className="text-sm text-ink-muted">No open slots this week. Check back soon.</p> : (
            <div className="space-y-4">
              {[...byDay.entries()].map(([day, slots]) => (
                <div key={day}>
                  <p className="mb-2 text-sm font-semibold">{fmtDate(day)}</p>
                  <div className="flex flex-wrap gap-2">
                    {slots.map((s, i) => (
                      <label key={s.id} className="cursor-pointer">
                        <input type="radio" name="slotId" value={s.id} required className="peer sr-only" defaultChecked={i === 0 && day === [...byDay.keys()][0]} />
                        <span className="block rounded-xl border border-line bg-white px-3.5 py-2 text-sm font-semibold peer-checked:border-forest peer-checked:bg-forest peer-checked:text-cream peer-focus-visible:ring-2 peer-focus-visible:ring-gold">{fmtTime(s.startsAt)}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card p-5">
          <h2 className="h2 mb-4">2. Chat or call</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {[["call", "Video call", "A private call link opens at your slot time."], ["chat", "In-app chat", "Message back and forth during your slot."]].map(([v, h, d]) => (
              <label key={v} className="cursor-pointer">
                <input type="radio" name="mode" value={v} defaultChecked={v === "call"} className="peer sr-only" />
                <span className="block rounded-xl border border-line bg-white p-4 peer-checked:border-forest peer-checked:ring-1 peer-checked:ring-forest">
                  <b className="block text-forest">{h}</b><span className="text-sm text-ink-muted">{d}</span>
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="h2 mb-1">3. Quick health intake</h2>
          <p className="mb-4 text-sm text-ink-muted">Your expert reads this before the consult. It's saved to your health record.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className="label" htmlFor="goal">Your goal</label><input id="goal" name="goal" className="input" defaultValue={user?.goal} placeholder="Lose 6 kg, more energy" /></div>
            <div><label className="label" htmlFor="diet">Diet</label>
              <select id="diet" name="diet" className="input" defaultValue={user?.dietType || "Vegetarian"}>
                {["Vegetarian", "Eggetarian", "Non-vegetarian", "Vegan", "Jain"].map((d) => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div><label className="label" htmlFor="labs">Latest lab values</label><input id="labs" name="labs" className="input" placeholder="Vit D 18, HbA1c 5.6" /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="conditions">Conditions or medicines</label><textarea id="conditions" name="conditions" rows={2} className="input" placeholder="Thyroid, on 50 mcg thyroxine" /></div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-forest p-5 text-cream">
          <div>
            <p className="text-sm text-cream/75">Total</p>
            <p className="font-display text-2xl">{inr(pro.consultPrice)}</p>
          </div>
          <button className="btn-gold" disabled={byDay.size === 0}>{user ? "Continue to payment" : "Log in and pay"}</button>
        </div>
      </form>
    </Page>
  );
}

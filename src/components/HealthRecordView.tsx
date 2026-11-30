import Link from "next/link";
import type { healthRecord } from "@/lib/record";
import { CalorieBars, WeightLine } from "./Charts";
import { Card, Empty, StatusPill } from "./ui";
import { fmtDate, fmtDateTime } from "@/lib/util";

type Rec = Awaited<ReturnType<typeof healthRecord>>;

// The lifelong record: shared between the client and every expert they have booked.
export function HealthRecordView({ rec, rxHref }: { rec: Rec; rxHref?: (id: number) => string }) {
  const { user, weights, labs, consults, rxs, totals } = rec;
  const loggedDays = totals.filter((d) => d.kcal > 0);
  const avg = loggedDays.length ? Math.round(loggedDays.reduce((s, d) => s + d.kcal, 0) / loggedDays.length) : 0;
  const avgP = loggedDays.length ? Math.round(loggedDays.reduce((s, d) => s + d.protein, 0) / loggedDays.length) : 0;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card title="Weight">
        <WeightLine points={weights.map((w) => ({ day: w.day, kg: w.kg }))} />
      </Card>
      <Card title="Last 14 days of eating">
        <CalorieBars days={totals} target={user.targetCalories} />
        <p className="mt-2 text-sm text-ink-muted">Average <b className="text-ink">{avg} kcal</b> and <b className="text-ink">{avgP} g protein</b> on {loggedDays.length} logged days. Target {user.targetProtein} g protein.</p>
      </Card>

      <Card title="Lab results">
        {labs.length === 0 ? <Empty title="No lab results yet" /> : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Date</th><th>Test</th><th>Result</th><th>Note</th></tr></thead>
              <tbody>{labs.map((l) => <tr key={l.id}><td className="whitespace-nowrap">{fmtDate(l.day)}</td><td>{l.test}</td><td className="tabular font-semibold">{l.value} {l.unit}</td><td className="text-ink-muted">{l.note}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Prescriptions">
        {rxs.length === 0 ? <Empty title="No prescriptions yet" /> : (
          <ul className="space-y-3">
            {rxs.map((r) => (
              <li key={r.id} className="rounded-xl border border-line p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-forest">{r.proName}</p>
                  <span className="text-xs text-ink-muted">{fmtDate(r.createdAt)}</span>
                </div>
                <ul className="mt-1 text-sm">{r.items.map((i) => <li key={i.id}>• {i.label}: {i.dosage}</li>)}</ul>
                {rxHref && <Link href={rxHref(r.id)} className="mt-2 inline-block text-sm font-semibold text-sage hover:underline">Open prescription →</Link>}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Consultation history" className="lg:col-span-2">
        {consults.length === 0 ? <Empty title="No consultations yet" /> : (
          <ol className="space-y-4">
            {consults.map(({ b, proName, proTitle }) => (
              <li key={b.id} className="grid gap-3 border-l-2 border-sage/40 pl-4 md:grid-cols-[220px_1fr]">
                <div>
                  <p className="font-semibold">{fmtDateTime(b.startsAt)}</p>
                  <p className="text-sm text-ink-muted">{proName} · {proTitle}</p>
                  <div className="mt-1"><StatusPill status={b.status} /></div>
                </div>
                <div className="grid gap-2 text-sm sm:grid-cols-2">
                  <div className="rounded-xl bg-cream p-3"><p className="label">Intake</p><p className="whitespace-pre-line">{b.intake || "–"}</p></div>
                  <div className="rounded-xl bg-forest-50 p-3"><p className="label">Expert notes</p><p className="whitespace-pre-line">{b.proNotes || "–"}</p></div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  );
}

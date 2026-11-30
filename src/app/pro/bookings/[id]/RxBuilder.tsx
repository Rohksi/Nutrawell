"use client";
import { useState } from "react";
import { createPrescription } from "@/app/actions/pro";

type P = { id: number; name: string; brandName: string; price: number; category: string; labTested: boolean };

export function RxBuilder({ bookingId, products, categories }: { bookingId: number; products: P[]; categories: Record<string, string> }) {
  const [rows, setRows] = useState([{ category: "whey" }]);
  const [picked, setPicked] = useState<Record<number, number[]>>({});

  function toggle(row: number, id: number) {
    setPicked((p) => {
      const cur = p[row] ?? [];
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= 3 ? cur : [...cur, id];
      return { ...p, [row]: next };
    });
  }

  return (
    <form action={createPrescription} className="space-y-4">
      <input type="hidden" name="bookingId" value={bookingId} />
      {rows.map((r, i) => (
        <fieldset key={i} className="rounded-xl border border-line p-4">
          <legend className="px-1 text-sm font-semibold text-forest">Item {i + 1}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label" htmlFor={`lab-${i}`}>What it's for</label><input id={`lab-${i}`} name={`label_${i}`} required className="input" placeholder="Protein top-up" /></div>
            <div><label className="label" htmlFor={`cat-${i}`}>Category</label>
              <select id={`cat-${i}`} name={`category_${i}`} className="input" value={r.category} onChange={(e) => { const v = e.target.value; setRows((rs) => rs.map((x, j) => (j === i ? { category: v } : x))); setPicked((p) => ({ ...p, [i]: [] })); }}>
                {Object.entries(categories).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2"><label className="label" htmlFor={`dos-${i}`}>Dosage & duration</label><input id={`dos-${i}`} name={`dosage_${i}`} className="input" placeholder="1 scoop after workout, 12 weeks" /></div>
          </div>
          <p className="label mt-3">Options for the client (pick 2–3)</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {products.filter((p) => p.category === r.category).map((p) => {
              const on = (picked[i] ?? []).includes(p.id);
              return (
                <label key={p.id} className={`flex cursor-pointer items-start gap-2 rounded-xl border p-2.5 text-sm ${on ? "border-forest bg-forest-50" : "border-line bg-white"}`}>
                  <input type="checkbox" name={`opt_${i}`} value={p.id} checked={on} onChange={() => toggle(i, p.id)} className="mt-0.5 accent-[#164B35]" />
                  <span><b className="block leading-snug">{p.name}</b><span className="text-ink-muted">{p.brandName} · ₹{p.price.toLocaleString("en-IN")}{p.labTested ? " · lab-tested" : ""}</span></span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
      <div className="flex flex-wrap gap-2">
        {rows.length < 4 && <button type="button" className="btn-ghost btn-sm" onClick={() => setRows((rs) => [...rs, { category: "vitamin-d" }])}>+ Add another item</button>}
        {rows.length > 1 && <button type="button" className="btn-ghost btn-sm" onClick={() => { setRows((rs) => rs.slice(0, -1)); setPicked((p) => ({ ...p, [rows.length - 1]: [] })); }}>Remove last item</button>}
      </div>
      <div><label className="label" htmlFor="rx-notes">Note to the client</label><textarea id="rx-notes" name="notes" rows={3} className="input" placeholder="Why these, when to take them, when to retest" /></div>
      <button className="btn-primary w-full">Send prescription</button>
    </form>
  );
}

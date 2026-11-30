import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { listProducts, per10gProtein, perServing } from "@/lib/catalog";
import { fmtDate, inr } from "@/lib/util";
import { Page, PageTitle } from "@/components/ui";
import { addPrescriptionToCart } from "@/app/actions/client";

export const metadata = { title: "Prescription" };

// Prescription = shoppable links: each prescribed item with 2–3 verified options.
export default async function RxPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser("client", `/me/rx/${id}`);
  const db = await getDb();
  const [row] = await db
    .select({ rx: t.prescriptions, pro: t.professionals })
    .from(t.prescriptions)
    .innerJoin(t.professionals, eq(t.prescriptions.proId, t.professionals.id))
    .where(and(eq(t.prescriptions.id, Number(id) || 0), eq(t.prescriptions.clientId, user.id)));
  if (!row) redirect("/me");
  const items = await db.select().from(t.rxItems).where(eq(t.rxItems.rxId, row.rx.id));
  const opts = items.length ? await db.select().from(t.rxOptions).where(inArray(t.rxOptions.rxItemId, items.map((i) => i.id))) : [];
  const products = await listProducts({ ids: [...new Set(opts.map((o) => o.productId))] });

  return (
    <Page narrow>
      <PageTitle eyebrow={`Prescription · ${fmtDate(row.rx.createdAt)}`} title={`From ${row.pro.displayName}`} sub={row.rx.notes} />
      <form action={addPrescriptionToCart} className="space-y-6">
        <input type="hidden" name="rxId" value={row.rx.id} />
        {items.map((item) => {
          const choices = opts.filter((o) => o.rxItemId === item.id).map((o) => products.find((p) => p.id === o.productId)).filter((p): p is NonNullable<typeof p> => !!p);
          const cheapest = Math.min(...choices.map((c) => per10gProtein(c) ?? perServing(c)));
          return (
            <fieldset key={item.id} className="card p-5">
              <legend className="sr-only">{item.label}</legend>
              <p className="eyebrow">{item.label}</p>
              <p className="mt-1 font-semibold">{item.dosage}</p>
              <div className="mt-4 grid gap-2">
                {choices.map((p, i) => {
                  const value = per10gProtein(p) ?? perServing(p);
                  return (
                    <label key={p.id} className="cursor-pointer">
                      <input type="radio" name={`pick_${item.id}`} value={p.id} defaultChecked={i === 0} className="peer sr-only" />
                      <span className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 rounded-xl border border-line bg-white p-4 peer-checked:border-forest peer-checked:bg-forest-50/60 peer-checked:ring-1 peer-checked:ring-forest peer-focus-visible:ring-2 peer-focus-visible:ring-gold">
                        <span className="font-semibold">{p.name}</span>
                        <span className="tabular text-right font-bold text-forest">{inr(p.price)}</span>
                        <span className="text-sm text-ink-muted">
                          {p.brandName}
                          {p.proteinPerServing ? ` · ${p.proteinPerServing} g protein/serving` : ""}
                          {p.labTested ? " · lab-tested" : ""}
                        </span>
                        <span className="tabular text-right text-sm text-ink-muted">{per10gProtein(p) ? `${inr(value)} / 10 g protein` : `${inr(value)} / serving`}</span>
                        {Math.abs(value - cheapest) < 0.01 && choices.length > 1 && <span className="pill col-span-2 w-fit bg-gold-soft text-gold-deep">Best value</span>}
                      </span>
                    </label>
                  );
                })}
                <label className="cursor-pointer">
                  <input type="radio" name={`pick_${item.id}`} value="none" className="peer sr-only" />
                  <span className="block rounded-xl border border-dashed border-line p-3 text-sm text-ink-muted peer-checked:border-forest peer-checked:text-forest">I already have this</span>
                </label>
              </div>
            </fieldset>
          );
        })}
        <button className="btn-primary w-full">Add selected to cart</button>
      </form>
    </Page>
  );
}

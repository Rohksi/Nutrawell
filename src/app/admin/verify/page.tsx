import { eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { CATEGORIES, compactNumber, inr } from "@/lib/util";
import { Card, Empty, Page, PageTitle } from "@/components/ui";
import { approveProduct, verifyBrand, verifyPro } from "@/app/actions/admin";

export const metadata = { title: "Verification" };

export default async function Verify() {
  await requireUser("admin", "/admin/verify");
  const db = await getDb();
  const pros = await db.select({ p: t.professionals, phone: t.users.phone }).from(t.professionals).innerJoin(t.users, eq(t.professionals.userId, t.users.id)).where(eq(t.professionals.verified, false));
  const brands = await db.select().from(t.brands).where(eq(t.brands.verified, false));
  const products = await db.select({ p: t.products, brand: t.brands.name }).from(t.products).innerJoin(t.brands, eq(t.products.brandId, t.brands.id)).where(eq(t.products.approved, false));
  return (
    <Page>
      <PageTitle eyebrow="Trust & safety" title="Verification queue" sub="Check licences on the IDA / NMC registers and FSSAI's FoSCoS portal before approving." />
      <div className="grid gap-5 lg:grid-cols-3">
        <Card title={`Experts (${pros.length})`}>
          {pros.length === 0 ? <Empty title="All caught up" /> : pros.map(({ p, phone }) => (
            <div key={p.id} className="mb-3 rounded-xl border border-line p-3 text-sm">
              <p className="font-semibold">{p.displayName}</p>
              <p className="text-ink-muted">{p.title} · licence <b className="text-ink">{p.licenseNo}</b></p>
              <p className="text-ink-muted">@{p.instagram || "–"} · {compactNumber(p.followers)} followers · {phone}</p>
              <form action={verifyPro} className="mt-2"><input type="hidden" name="id" value={p.id} /><button className="btn-primary btn-sm">Approve licence</button></form>
            </div>
          ))}
        </Card>
        <Card title={`Brands (${brands.length})`}>
          {brands.length === 0 ? <Empty title="All caught up" /> : brands.map((b) => (
            <div key={b.id} className="mb-3 rounded-xl border border-line p-3 text-sm">
              <p className="font-semibold">{b.name}</p><p className="text-ink-muted">FSSAI {b.fssaiLicense}</p>
              <form action={verifyBrand} className="mt-2"><input type="hidden" name="id" value={b.id} /><button className="btn-primary btn-sm">Approve brand</button></form>
            </div>
          ))}
        </Card>
        <Card title={`Products (${products.length})`}>
          {products.length === 0 ? <Empty title="All caught up" /> : products.map(({ p, brand }) => (
            <div key={p.id} className="mb-3 rounded-xl border border-line p-3 text-sm">
              <p className="font-semibold">{p.name}</p>
              <p className="text-ink-muted">{brand} · {CATEGORIES[p.category]} · {inr(p.price)} (cost {inr(p.supplierCost)})</p>
              <p className="mt-1">{p.labTested ? `Lab: ${p.labReport || "claimed, no summary"}` : "No lab test"}</p>
              <form action={approveProduct} className="mt-2"><input type="hidden" name="id" value={p.id} /><button className="btn-primary btn-sm">Approve product</button></form>
            </div>
          ))}
        </Card>
      </div>
    </Page>
  );
}

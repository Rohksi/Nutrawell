import Link from "next/link";
import { FEES, inr } from "@/lib/util";
import { Page, PageTitle } from "@/components/ui";

export const metadata = { title: "For brands" };

export default function ForBrands() {
  return (
    <Page narrow>
      <PageTitle eyebrow="For supplement brands" title="Be the product experts prescribe" sub="Nutrawell lists FSSAI-licensed brands only, and shows lab results next to every claim." action={<Link href="/brand/onboarding" className="btn-primary">List my brand</Link>} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card p-5"><p className="eyebrow">Free listing</p><p className="mt-2 text-sm">List approved products at no cost. You set the price to Nutrawell; we handle checkout, support and refunds. Ship yourself or through a retail partner.</p></div>
        <div className="rounded-2xl bg-forest p-5 text-cream"><p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">Featured shelf</p><p className="mt-2 font-display text-2xl">{inr(FEES.shelfPrice)} / 30 days</p><p className="mt-1 text-sm text-cream/75">First place in the shop, brand comparisons and the product picker experts use when they prescribe.</p></div>
        <div className="card p-5 sm:col-span-2"><p className="eyebrow">What you see</p><p className="mt-2 text-sm">Units sold, sales value and how often experts chose your product in a prescription.</p></div>
      </div>
    </Page>
  );
}

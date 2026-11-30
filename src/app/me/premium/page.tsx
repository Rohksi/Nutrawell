import { requireUser } from "@/lib/auth";
import { FEES, fmtDate, inr, isPremium } from "@/lib/util";
import { Notice, Page, PageTitle } from "@/components/ui";
import { buyPremium } from "@/app/actions/client";

export const metadata = { title: "Premium" };

export default async function Premium({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { ok } = await searchParams;
  const user = await requireUser("client", "/me/premium");
  const active = isPremium(user);
  const perks = [
    ["Photo calorie AI", "Snap a plate and get every item, portion, calories and macros."],
    ["Priority booking", "See new slots from your expert before everyone else."],
    ["Progress reports", "Weekly summary of meals, protein, workouts and weight, shared with your expert."],
  ];
  return (
    <Page narrow>
      <PageTitle eyebrow="Premium" title={active ? "You're on Premium" : "Get more from every consult"} sub={active ? `Active until ${fmtDate(user.premiumUntil!)}. Renewing adds 30 days.` : undefined} />
      {ok && <Notice tone="ok">Payment received. Premium is active.</Notice>}
      <div className="grid gap-5 md:grid-cols-[1.2fr_1fr]">
        <ul className="space-y-3">
          {perks.map(([h, b]) => (
            <li key={h} className="card p-4"><p className="font-semibold text-forest">{h}</p><p className="text-sm text-ink-muted">{b}</p></li>
          ))}
        </ul>
        <form action={buyPremium} className="h-fit rounded-2xl bg-forest p-6 text-cream">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">Nutrawell Premium</p>
          <p className="mt-2 font-display text-4xl">{inr(FEES.premiumPrice)}<span className="text-base text-cream/70"> / month</span></p>
          <p className="mt-2 text-sm text-cream/75">Cancel any time. No auto-renewal: you choose when to extend.</p>
          <button className="btn-gold mt-5 w-full">{active ? "Add 30 days" : "Start Premium"}</button>
        </form>
      </div>
    </Page>
  );
}

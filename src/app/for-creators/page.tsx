import Link from "next/link";
import { FEES, inr } from "@/lib/util";
import { Page, PageTitle } from "@/components/ui";

export const metadata = { title: "For creators" };

export default function ForCreators() {
  const rows = [
    ["Your bio link becomes a clinic", "Followers land on your own Nutrawell page, log in with an OTP and book in under a minute."],
    ["Get paid in the app", `Clients pay up front. You keep ${100 - FEES.consultTakeRate * 100}% of every consult, paid out weekly.`],
    ["Prescribe, don't just recommend", `Each prescription item links to 2–3 verified products. You earn ${FEES.creatorProductCommission * 100}% on what clients buy.`],
    ["Client records that follow up for you", "Intake, notes, labs, meals, workouts and weight in one record you can open before every consult."],
    ["Grow with other creators", `Invite a colleague with your code and earn ${inr(FEES.referralReward)} when they complete a first consult.`],
  ];
  return (
    <Page narrow>
      <PageTitle eyebrow="For nutritionists & doctors" title="Turn your audience into a practice" sub="Free to join. Licence-verified experts only." action={<Link href="/pro/onboarding" className="btn-primary">Set up my practice</Link>} />
      <ol className="space-y-3">
        {rows.map(([h, b], i) => (
          <li key={h} className="card flex gap-4 p-5"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold text-sm font-bold text-forest">{i + 1}</span><span><b className="block text-forest">{h}</b><span className="text-sm text-ink-muted">{b}</span></span></li>
        ))}
      </ol>
      <p className="mt-6 text-sm text-ink-muted">Optional professional plan: priority listing and full CRM for {inr(FEES.proPlanPrice)}/month.</p>
    </Page>
  );
}

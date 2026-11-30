import Link from "next/link";
import { eq, desc } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { Avatar } from "@/components/ui";
import { compactNumber, FEES, inr } from "@/lib/util";

export default async function Home() {
  const db = await getDb();
  const experts = await db.select().from(t.professionals).where(eq(t.professionals.verified, true)).orderBy(desc(t.professionals.followers)).limit(3);

  const steps = [
    ["Tap the bio link", "Open your nutritionist's Nutrawell page from Instagram and log in with an OTP."],
    ["Book a verified consult", "Pick a slot, chat or call, pay in the app. Your intake reaches the expert before you talk."],
    ["Get a shoppable prescription", "Every item comes with two or three FSSAI-licensed options to choose from."],
    ["Compare and buy", "Price per serving, protein per scoop and lab-test status side by side."],
    ["Track and repeat", "Snap your plate, log workouts and weight. Your expert sees the same record."],
  ];

  return (
    <main>
      <section className="bg-forest text-cream">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1.2fr_1fr] md:py-20">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">Personalised health &amp; wellness</p>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.08] sm:text-5xl text-balance">
              Consult the nutritionist you follow. Buy what they prescribe. See it work.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-cream/80">
              Advice, consultations, verified supplements and progress tracking usually live in five different places. Nutrawell puts them in one.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/experts" className="btn-gold">Find an expert</Link>
              <Link href="/login" className="btn border border-cream/30 text-cream hover:bg-forest-600">Log in</Link>
            </div>
          </div>
          <div className="grid content-center gap-3">
            {[["73%", "of Indians eat too little protein (IMRB 2017)"], ["25 of 36", "popular protein powders tested in India were mislabelled (2024 study)"], ["5 taps", "from a creator's bio link to a verified purchase on Nutrawell"]].map(([v, l]) => (
              <div key={v} className="rounded-2xl bg-forest-600 p-5">
                <p className="font-display text-3xl text-gold">{v}</p>
                <p className="mt-1 text-sm text-cream/80">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <p className="eyebrow">How it works</p>
        <h2 className="h1 mt-2 max-w-2xl">One journey instead of five apps</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-5">
          {steps.map(([h, b], i) => (
            <li key={h} className="card p-5">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-gold text-sm font-bold text-forest">{i + 1}</span>
              <p className="mt-3 font-semibold text-forest">{h}</p>
              <p className="mt-1 text-sm text-ink-muted">{b}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Verified experts</p>
            <h2 className="h1 mt-2">Nutritionists and doctors you already follow</h2>
          </div>
          <Link href="/experts" className="btn-ghost">See all experts</Link>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {experts.map((p) => (
            <Link key={p.id} href={`/c/${p.handle}`} className="card flex gap-4 p-5 transition hover:border-sage">
              <Avatar name={p.displayName} size={56} />
              <div className="min-w-0">
                <p className="font-semibold text-forest">{p.displayName}</p>
                <p className="text-sm text-ink-muted">{p.title}</p>
                <p className="mt-2 text-sm"><b className="tabular">{compactNumber(p.followers)}</b> followers · consult {inr(p.consultPrice)}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-20 sm:px-6 md:grid-cols-3">
        <div className="card p-6">
          <p className="eyebrow">For you</p>
          <h3 className="h2 mt-2">Free to start</h3>
          <p className="mt-2 text-sm text-ink-muted">Book consults, shop and log meals for free. Premium adds photo calorie AI, priority booking and progress reports for {inr(FEES.premiumPrice)}/month.</p>
          <Link href="/login" className="btn-primary mt-4">Create an account</Link>
        </div>
        <div className="card p-6">
          <p className="eyebrow">For nutritionists &amp; doctors</p>
          <h3 className="h2 mt-2">Run your practice from your bio link</h3>
          <p className="mt-2 text-sm text-ink-muted">Bookings, payments, client records and earnings from the products you recommend. Keep 90% of every consult.</p>
          <Link href="/for-creators" className="btn-ghost mt-4">How it works for creators</Link>
        </div>
        <div className="card p-6">
          <p className="eyebrow">For supplement brands</p>
          <h3 className="h2 mt-2">Get on the prescribed shelf</h3>
          <p className="mt-2 text-sm text-ink-muted">FSSAI-licensed brands list for free and can feature on the shelf for {inr(FEES.shelfPrice)}/month.</p>
          <Link href="/for-brands" className="btn-ghost mt-4">List your products</Link>
        </div>
      </section>
    </main>
  );
}

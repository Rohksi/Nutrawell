import { redirect } from "next/navigation";
import { getUser, homeFor } from "@/lib/auth";
import { demoMode } from "@/lib/util";
import { demoLogin } from "@/app/actions/auth";
import { Page } from "@/components/ui";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Log in" };

const DEMO = [
  ["9000000010", "Client", "Neha · premium, with history"],
  ["9000000002", "Nutritionist", "Dt. Aanya Mehra"],
  ["9000000006", "Brand", "PureLeaf Nutrition"],
  ["9000000001", "Admin", "Nutrawell team"],
];

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await getUser();
  if (user) redirect(next?.startsWith("/") ? next : homeFor(user));

  return (
    <Page narrow>
      <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-[1fr_0.9fr]">
        <section className="card p-6 sm:p-8">
          <p className="eyebrow mb-2">Welcome</p>
          <h1 className="h1 mb-2">Log in with your phone</h1>
          <p className="mb-6 text-sm text-ink-muted">No password. We send a one-time code to your mobile.</p>
          <LoginForm next={next} />
        </section>
        {demoMode() && (
          <section className="rounded-2xl bg-forest p-6 text-cream sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">Demo accounts</p>
            <h2 className="mt-2 font-display text-2xl">Try every side of Nutrawell</h2>
            <p className="mt-2 text-sm text-cream/75">One click, no code. These buttons disappear when DEMO_MODE is turned off.</p>
            <div className="mt-5 space-y-2">
              {DEMO.map(([phone, role, who]) => (
                <form key={phone} action={demoLogin}>
                  <input type="hidden" name="phone" value={phone} />
                  <button className="flex w-full items-center justify-between rounded-xl bg-forest-600 px-4 py-3 text-left hover:brightness-110">
                    <span>
                      <span className="block font-semibold">{role}</span>
                      <span className="block text-xs text-cream/70">{who}</span>
                    </span>
                    <span className="text-gold">→</span>
                  </button>
                </form>
              ))}
            </div>
          </section>
        )}
      </div>
    </Page>
  );
}

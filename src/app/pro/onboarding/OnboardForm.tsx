"use client";
import { useActionState } from "react";
import { becomePro, type OnboardState } from "@/app/actions/pro";

export function OnboardForm({ defaultName }: { defaultName: string }) {
  const [state, action, pending] = useActionState<OnboardState, FormData>(becomePro, {});
  return (
    <form action={action} className="card grid gap-4 p-6 sm:grid-cols-2">
      <div><label className="label" htmlFor="o-name">Name as shown to clients</label><input id="o-name" name="displayName" required defaultValue={defaultName} className="input" placeholder="Dt. Aanya Mehra" /></div>
      <div><label className="label" htmlFor="o-title">Title</label><input id="o-title" name="title" required className="input" placeholder="Clinical nutritionist" /></div>
      <div><label className="label" htmlFor="o-handle">Bio-link handle</label>
        <div className="flex"><span className="grid place-items-center rounded-l-xl border border-r-0 border-line bg-cream px-2 text-xs text-ink-muted">/c/</span><input id="o-handle" name="handle" required pattern="[a-z0-9_.]{3,30}" className="input rounded-l-none" placeholder="aanya" /></div>
      </div>
      <div><label className="label" htmlFor="o-lic">Registration / licence no.</label><input id="o-lic" name="licenseNo" required className="input" placeholder="IDA or NMC number" /></div>
      <div><label className="label" htmlFor="o-ig">Instagram handle</label><input id="o-ig" name="instagram" className="input" placeholder="@yourhandle" /></div>
      <div><label className="label" htmlFor="o-fol">Followers</label><input id="o-fol" name="followers" type="number" min={0} className="input" placeholder="120000" /></div>
      <div><label className="label" htmlFor="o-price">Consult price (₹ for 30 min)</label><input id="o-price" name="consultPrice" type="number" min={100} defaultValue={500} className="input" /></div>
      <div><label className="label" htmlFor="o-ref">Referral code (optional)</label><input id="o-ref" name="referral" className="input" placeholder="From a creator who invited you" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="o-spec">Specialties (comma separated)</label><input id="o-spec" name="specialties" className="input" placeholder="PCOS, Fat loss, Thyroid" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="o-bio">Short bio</label><textarea id="o-bio" name="bio" rows={3} className="input" /></div>
      {state.error && <p className="text-sm text-red-700 sm:col-span-2">{state.error}</p>}
      <button className="btn-primary sm:col-span-2" disabled={pending}>{pending ? "Creating…" : "Create my practice"}</button>
    </form>
  );
}

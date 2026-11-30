"use client";
import { useActionState } from "react";
import { becomeBrand, type BrandState } from "@/app/actions/brand";

export function BrandForm() {
  const [state, action, pending] = useActionState<BrandState, FormData>(becomeBrand, {});
  return (
    <form action={action} className="card space-y-4 p-6">
      <div><label className="label" htmlFor="b-name">Brand name</label><input id="b-name" name="name" required className="input" /></div>
      <div><label className="label" htmlFor="b-fssai">FSSAI licence number</label><input id="b-fssai" name="fssai" required inputMode="numeric" className="input tabular" placeholder="14 digits" /></div>
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Creating…" : "Create brand account"}</button>
    </form>
  );
}

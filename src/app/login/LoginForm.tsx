"use client";
import { useActionState } from "react";
import { requestOtp, verifyOtp, type LoginState } from "@/app/actions/auth";

export function LoginForm({ next }: { next?: string }) {
  const [phoneState, sendCode, sending] = useActionState<LoginState, FormData>(requestOtp, { step: "phone", next });
  const [codeState, checkCode, checking] = useActionState<LoginState, FormData>(verifyOtp, { step: "code" });

  const atCode = phoneState.step === "code";
  return (
    <div className="space-y-5">
      <form action={sendCode} className="space-y-3">
        <input type="hidden" name="next" value={next ?? ""} />
        <label className="label" htmlFor="phone">Mobile number</label>
        <div className="flex gap-2">
          <span className="grid place-items-center rounded-xl border border-line bg-cream px-3 text-sm font-semibold">+91</span>
          <input id="phone" name="phone" inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" className="input" defaultValue={phoneState.phone} required />
        </div>
        {phoneState.error && <p className="text-sm text-red-700">{phoneState.error}</p>}
        <button className={atCode ? "btn-ghost w-full" : "btn-primary w-full"} disabled={sending}>
          {sending ? "Sending…" : atCode ? "Send a new code" : "Send OTP"}
        </button>
      </form>

      {atCode && (
        <form action={checkCode} className="space-y-3 border-t border-line pt-5">
          <input type="hidden" name="phone" value={phoneState.phone} />
          <input type="hidden" name="next" value={phoneState.next ?? ""} />
          {phoneState.shown && (
            <p className="rounded-xl bg-gold-soft px-3 py-2 text-sm text-gold-deep">
              Demo mode: your code is <b className="tabular tracking-widest">{phoneState.shown}</b>
            </p>
          )}
          <div>
            <label className="label" htmlFor="code">6-digit code</label>
            <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="input tabular tracking-[0.4em]" required />
          </div>
          <div>
            <label className="label" htmlFor="name">Your name (first time only)</label>
            <input id="name" name="name" autoComplete="name" className="input" placeholder="Neha Patel" />
          </div>
          {codeState.error && <p className="text-sm text-red-700">{codeState.error}</p>}
          <button className="btn-primary w-full" disabled={checking}>{checking ? "Checking…" : "Log in"}</button>
        </form>
      )}
    </div>
  );
}

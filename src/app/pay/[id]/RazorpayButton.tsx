"use client";
import { useState } from "react";

type RzpResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RzpOptions = {
  key: string; amount: number; currency: string; order_id: string; name: string; description: string;
  prefill?: { contact?: string; name?: string }; theme?: { color: string };
  handler: (r: RzpResponse) => void; modal?: { ondismiss?: () => void };
};
declare global {
  interface Window { Razorpay?: new (o: RzpOptions) => { open: () => void } }
}

function loadScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export function RazorpayButton(props: { keyId: string; orderId: string; amount: number; paymentId: number; description: string; phone: string; name: string }) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function pay() {
    setBusy(true);
    setMsg("");
    if (!(await loadScript()) || !window.Razorpay) {
      setMsg("Couldn't load Razorpay. Check your connection and try again.");
      setBusy(false);
      return;
    }
    const rzp = new window.Razorpay({
      key: props.keyId, amount: props.amount * 100, currency: "INR", order_id: props.orderId,
      name: "Nutrawell", description: props.description,
      prefill: { contact: props.phone, name: props.name }, theme: { color: "#164B35" },
      modal: { ondismiss: () => setBusy(false) },
      handler: async (r) => {
        const res = await fetch("/api/razorpay/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ paymentId: props.paymentId, ...r }) });
        const data = (await res.json()) as { next?: string; error?: string };
        if (data.next) window.location.href = data.next;
        else { setMsg(data.error ?? "Payment could not be confirmed."); setBusy(false); }
      },
    });
    rzp.open();
  }

  return (
    <div>
      <button onClick={pay} disabled={busy} className="btn-gold w-full">{busy ? "Opening Razorpay…" : `Pay ₹${props.amount.toLocaleString("en-IN")}`}</button>
      {msg && <p className="mt-2 text-sm text-red-700">{msg}</p>}
    </div>
  );
}

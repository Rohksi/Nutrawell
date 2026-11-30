import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { afterPaymentPath, razorpayEnabled } from "@/lib/payments";
import { inr } from "@/lib/util";
import { Notice, Page } from "@/components/ui";
import { payDemo } from "@/app/actions/pay";
import { RazorpayButton } from "./RazorpayButton";

export const metadata = { title: "Payment" };

const LABEL: Record<string, string> = { booking: "Consultation", order: "Supplement order", premium: "Nutrawell Premium · 30 days", shelf: "Featured shelf · 30 days", pro_plan: "Professional plan · 30 days" };

export default async function PayPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ failed?: string }> }) {
  const { id } = await params;
  const { failed } = await searchParams;
  const user = await requireUser(undefined, `/pay/${id}`);
  const db = await getDb();
  const [p] = await db.select().from(t.payments).where(and(eq(t.payments.id, Number(id) || 0), eq(t.payments.userId, user.id)));
  if (!p) redirect("/");
  if (p.status === "paid") redirect(afterPaymentPath(p));
  const description = `${LABEL[p.purpose]} #${p.refId}`;

  return (
    <Page narrow>
      <div className="mx-auto max-w-md">
        {failed && <Notice tone="warn">The payment didn't go through. You haven't been charged. Try again.</Notice>}
        <section className="card overflow-hidden">
          <div className="bg-forest p-6 text-cream">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">Checkout</p>
            <p className="mt-2 text-cream/80">{description}</p>
            <p className="mt-1 font-display text-4xl">{inr(p.amount)}</p>
          </div>
          <div className="space-y-4 p-6">
            {razorpayEnabled() ? (
              <RazorpayButton keyId={process.env.RAZORPAY_KEY_ID!} orderId={p.providerOrderId} amount={p.amount} paymentId={p.id} description={description} phone={user.phone} name={user.name} />
            ) : (
              <>
                <p className="rounded-xl bg-gold-soft px-3 py-2 text-sm text-gold-deep">
                  Demo payment. No money moves. Add Razorpay keys to take real UPI and card payments.
                </p>
                <form action={payDemo} className="grid gap-2">
                  <input type="hidden" name="paymentId" value={p.id} />
                  <button name="outcome" value="success" className="btn-gold w-full">Pay {inr(p.amount)} with UPI (demo)</button>
                  <button name="outcome" value="fail" className="btn-ghost w-full">Simulate a failed payment</button>
                </form>
              </>
            )}
            <p className="text-center text-xs text-ink-muted">Payments are processed securely. Refunds go back to the original method.</p>
          </div>
        </section>
      </div>
    </Page>
  );
}

"use server";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { afterPaymentPath, fulfilPayment, markFailed, razorpayEnabled } from "@/lib/payments";

/** Simulated checkout used when no Razorpay keys are configured. */
export async function payDemo(form: FormData) {
  if (razorpayEnabled()) redirect("/");
  const user = await requireUser();
  const id = Number(form.get("paymentId"));
  const db = await getDb();
  const [p] = await db.select().from(t.payments).where(and(eq(t.payments.id, id), eq(t.payments.userId, user.id)));
  if (!p) redirect("/");
  if (form.get("outcome") === "fail") {
    await markFailed(p.id);
    redirect(`/pay/${p.id}?failed=1`);
  }
  await fulfilPayment(p.id, `demo_${Date.now()}`);
  redirect(afterPaymentPath(p));
}

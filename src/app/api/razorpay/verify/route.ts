import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { getUser } from "@/lib/auth";
import { afterPaymentPath, fulfilPayment, verifyRazorpaySignature } from "@/lib/payments";

// Razorpay Checkout calls back in the browser; the browser posts the result here.
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  const body = (await req.json()) as { paymentId: number; razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
  const db = await getDb();
  const [p] = await db.select().from(t.payments).where(and(eq(t.payments.id, Number(body.paymentId)), eq(t.payments.userId, user.id)));
  if (!p || p.providerOrderId !== body.razorpay_order_id) return NextResponse.json({ error: "Unknown payment" }, { status: 404 });
  if (!verifyRazorpaySignature(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature)) {
    return NextResponse.json({ error: "Signature check failed" }, { status: 400 });
  }
  await fulfilPayment(p.id, body.razorpay_payment_id);
  return NextResponse.json({ next: afterPaymentPath(p) });
}

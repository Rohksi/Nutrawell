import Link from "next/link";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { bookingFor } from "@/lib/access";
import { callLink } from "@/lib/calls";
import { fmtDateTime, inr } from "@/lib/util";
import { Avatar, Card, Notice, Page, StatusPill } from "@/components/ui";
import { Chat } from "@/components/Chat";
import { cancelBooking } from "@/app/actions/client";

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser("client", `/me/bookings/${id}`);
  const row = await bookingFor(user, Number(id) || 0);
  if (!row || row.b.clientId !== user.id) redirect("/me/bookings");
  const { b, pro } = row;
  const db = await getDb();
  const [rx] = await db.select().from(t.prescriptions).where(and(eq(t.prescriptions.bookingId, b.id), eq(t.prescriptions.clientId, user.id)));
  const live = b.status === "confirmed" || b.status === "completed";
  const soon = b.startsAt.getTime() - Date.now() < 15 * 60_000;

  return (
    <Page>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <Avatar name={pro.displayName} size={56} />
        <div className="flex-1">
          <p className="eyebrow">Consult #{b.id}</p>
          <h1 className="h1">{pro.displayName}</h1>
          <p className="text-sm text-ink-muted">{fmtDateTime(b.startsAt)} IST · {b.mode === "call" ? "Video call" : "Chat"} · {inr(b.price)}</p>
        </div>
        <StatusPill status={b.status} />
      </div>
      {b.status === "pending_payment" && <Notice tone="warn">This slot is held until you pay. <Link href="/me/bookings" className="underline">Back to consults</Link></Notice>}
      {b.status === "refund_requested" && <Notice tone="warn">Cancellation requested. Our team will refund you within 2 working days.</Notice>}

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Messages">
          <Chat bookingId={b.id} canSend={live} />
        </Card>
        <div className="grid content-start gap-5">
          {b.mode === "call" && live && (
            <Card title="Video call">
              <p className="text-sm text-ink-muted">{soon ? "Your room is open." : "The room opens 15 minutes before your slot. You can test it any time."}</p>
              <a href={callLink(b.id)} target="_blank" rel="noopener noreferrer" className={`${soon ? "btn-gold" : "btn-ghost"} mt-3 w-full`}>Join video call</a>
            </Card>
          )}
          {rx && (
            <Card title="Prescription">
              <p className="text-sm">{pro.displayName} wrote you a prescription with shoppable options.</p>
              <Link href={`/me/rx/${rx.id}`} className="btn-primary mt-3 w-full">Compare &amp; buy</Link>
            </Card>
          )}
          <Card title="Your intake">
            <p className="whitespace-pre-line text-sm">{b.intake}</p>
          </Card>
          {(b.status === "confirmed" || b.status === "pending_payment") && b.startsAt > new Date() && (
            <Card title={b.status === "pending_payment" ? "Release this slot" : "Cancel"}>
              <form action={cancelBooking} className="space-y-2">
                <input type="hidden" name="bookingId" value={b.id} />
                {b.status === "confirmed" && <textarea name="reason" rows={2} className="input" placeholder="Reason (optional)" />}
                <button className="btn-ghost w-full">{b.status === "confirmed" ? "Cancel and request refund" : "Cancel booking"}</button>
              </form>
            </Card>
          )}
        </div>
      </div>
    </Page>
  );
}

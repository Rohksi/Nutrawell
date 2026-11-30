import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { getPro, requireUser } from "@/lib/auth";
import { bookingFor } from "@/lib/access";
import { callLink } from "@/lib/calls";
import { listProducts } from "@/lib/catalog";
import { prescriptionsFor } from "@/lib/record";
import { CATEGORIES, fmtDateTime, inr } from "@/lib/util";
import { Card, Notice, Page, StatusPill } from "@/components/ui";
import { Chat } from "@/components/Chat";
import { completeBooking, saveNotes } from "@/app/actions/pro";
import { RxBuilder } from "./RxBuilder";

export default async function ProBooking({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ rx?: string }> }) {
  const { id } = await params;
  const { rx: rxMsg } = await searchParams;
  const user = await requireUser("pro", `/pro/bookings/${id}`);
  const pro = await getPro(user.id);
  const row = await bookingFor(user, Number(id) || 0);
  if (!pro || !row || row.pro.id !== pro.id) redirect("/pro");
  const { b } = row;
  const db = await getDb();
  const [client] = await db.select().from(t.users).where(eq(t.users.id, b.clientId));
  const rxs = (await prescriptionsFor({ clientId: b.clientId, proId: pro.id })).filter((r) => r.bookingId === b.id);
  const products = (await listProducts()).map((p) => ({ id: p.id, name: p.name, brandName: p.brandName, price: p.price, category: p.category, labTested: p.labTested }));
  const live = b.status === "confirmed" || b.status === "completed";

  return (
    <Page>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Consult #{b.id}</p>
          <h1 className="h1">{client?.name || "Client"}</h1>
          <p className="text-sm text-ink-muted">{fmtDateTime(b.startsAt)} IST · {b.mode === "call" ? "Video call" : "Chat"} · you earn {inr(b.price - b.platformFee)}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusPill status={b.status} />
          <Link href={`/pro/clients/${b.clientId}`} className="btn-ghost btn-sm">Full health record</Link>
        </div>
      </div>
      {rxMsg === "empty" && <Notice tone="warn">Add at least one item with product options.</Notice>}

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="grid content-start gap-5">
          <Card title="Messages"><Chat bookingId={b.id} canSend={live} /></Card>
          <Card title="Prescription">
            {rxs.length > 0 ? (
              <div className="space-y-3">
                {rxs.map((r) => (
                  <div key={r.id} className="rounded-xl bg-forest-50 p-3 text-sm">
                    <ul>{r.items.map((i) => <li key={i.id}>• <b>{i.label}</b>: {i.dosage} ({CATEGORIES[i.category] ?? i.category})</li>)}</ul>
                    {r.notes && <p className="mt-2 text-ink-muted">{r.notes}</p>}
                  </div>
                ))}
                <p className="text-sm text-ink-muted">The client sees each item with the options you chose and can buy in one step.</p>
              </div>
            ) : live ? (
              <RxBuilder bookingId={b.id} products={products} categories={CATEGORIES} />
            ) : <p className="text-sm text-ink-muted">You can prescribe once the consult is paid.</p>}
          </Card>
        </div>
        <div className="grid content-start gap-5">
          {b.mode === "call" && live && (
            <Card title="Video call">
              <a href={callLink(b.id)} target="_blank" rel="noopener noreferrer" className="btn-gold w-full">Join video call</a>
            </Card>
          )}
          <Card title="Client intake"><p className="whitespace-pre-line text-sm">{b.intake}</p></Card>
          <Card title="Your notes">
            <form action={saveNotes} className="space-y-2">
              <input type="hidden" name="bookingId" value={b.id} />
              <label className="sr-only" htmlFor="notes">Notes</label>
              <textarea id="notes" name="notes" rows={5} defaultValue={b.proNotes} className="input" placeholder="Saved to the client's health record" />
              <button className="btn-ghost btn-sm">Save notes</button>
            </form>
          </Card>
          {b.status === "confirmed" && (
            <form action={completeBooking}>
              <input type="hidden" name="bookingId" value={b.id} />
              <button className="btn-primary w-full">Mark consult as completed</button>
            </form>
          )}
        </div>
      </div>
    </Page>
  );
}

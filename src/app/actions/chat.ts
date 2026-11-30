"use server";
import { asc, eq, and, gt } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { getUser } from "@/lib/auth";
import { bookingFor } from "@/lib/access";

export type ChatMessage = { id: number; body: string; mine: boolean; sender: string; at: string };

export async function fetchMessages(bookingId: number, afterId = 0): Promise<ChatMessage[] | { error: string }> {
  const user = await getUser();
  if (!user) return { error: "Log in again." };
  const row = await bookingFor(user, bookingId);
  if (!row) return { error: "Not your conversation." };
  const db = await getDb();
  const rows = await db
    .select({ m: t.messages, name: t.users.name, role: t.users.role })
    .from(t.messages)
    .innerJoin(t.users, eq(t.messages.senderId, t.users.id))
    .where(and(eq(t.messages.bookingId, bookingId), gt(t.messages.id, afterId)))
    .orderBy(asc(t.messages.id));
  return rows.map((r) => ({ id: r.m.id, body: r.m.body, mine: r.m.senderId === user.id, sender: r.role === "pro" ? row.pro.displayName : r.name, at: r.m.createdAt.toISOString() }));
}

export async function sendMessage(bookingId: number, body: string): Promise<{ ok: true } | { error: string }> {
  const user = await getUser();
  if (!user) return { error: "Log in again." };
  const row = await bookingFor(user, bookingId);
  if (!row) return { error: "Not your conversation." };
  if (!["confirmed", "completed"].includes(row.b.status)) return { error: "Chat opens once the consult is paid." };
  const text = body.trim().slice(0, 2000);
  if (!text) return { error: "Type a message first." };
  const db = await getDb();
  await db.insert(t.messages).values({ bookingId, senderId: user.id, body: text });
  return { ok: true };
}

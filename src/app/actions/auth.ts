"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { createSession, destroySession, homeFor } from "@/lib/auth";
import { checkOtp, issueOtp, normalisePhone } from "@/lib/otp";
import { demoMode } from "@/lib/util";

export type LoginState = { step: "phone" | "code"; phone?: string; shown?: string | null; error?: string; next?: string };

function safeNext(next: unknown): string | undefined {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : undefined;
}

export async function requestOtp(_: LoginState, form: FormData): Promise<LoginState> {
  const phone = normalisePhone(String(form.get("phone") ?? ""));
  const next = safeNext(form.get("next"));
  if (!phone) return { step: "phone", error: "Enter a 10-digit Indian mobile number.", next };
  const { shown } = await issueOtp(phone);
  return { step: "code", phone, shown, next };
}

export async function verifyOtp(prev: LoginState, form: FormData): Promise<LoginState> {
  const phone = normalisePhone(String(form.get("phone") ?? ""));
  const code = String(form.get("code") ?? "");
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const next = safeNext(form.get("next"));
  if (!phone) return { step: "phone", error: "Start again with your mobile number." };
  if (!(await checkOtp(phone, code))) return { ...prev, step: "code", phone, error: "That code is wrong or has expired." };

  const db = await getDb();
  let [user] = await db.select().from(t.users).where(eq(t.users.phone, phone));
  if (!user) {
    // First login: attribute the client to the creator whose bio link they came from.
    const ref = (await cookies()).get("nw_ref")?.value;
    let referredByProId: number | null = null;
    if (ref) {
      const [pro] = await db.select().from(t.professionals).where(eq(t.professionals.handle, ref));
      referredByProId = pro?.id ?? null;
    }
    [user] = await db.insert(t.users).values({ phone, name, referredByProId }).returning();
  } else if (name && !user.name) {
    await db.update(t.users).set({ name }).where(eq(t.users.id, user.id));
  }
  await createSession(user.id);
  redirect(next ?? homeFor(user));
}

export async function demoLogin(form: FormData) {
  if (!demoMode()) redirect("/login");
  const phone = normalisePhone(String(form.get("phone") ?? ""));
  const db = await getDb();
  const [user] = phone ? await db.select().from(t.users).where(eq(t.users.phone, phone)) : [];
  if (!user) redirect("/login");
  await createSession(user.id);
  redirect(homeFor(user));
}

export async function logout() {
  await destroySession();
  redirect("/");
}

export async function rememberCreator(handle: string) {
  if (!/^[a-z0-9_.]{2,30}$/.test(handle)) return;
  (await cookies()).set("nw_ref", handle, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
}

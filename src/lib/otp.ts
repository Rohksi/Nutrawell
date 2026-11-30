import "server-only";
import { randomInt } from "crypto";
import { and, eq, gt, desc } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { demoMode } from "./util";

export function normalisePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

/** Creates a code and sends it. Returns the code only in demo mode, so the page can show it. */
export async function issueOtp(phone: string): Promise<{ shown: string | null }> {
  const db = await getDb();
  const code = String(randomInt(100000, 1000000));
  await db.insert(t.otpCodes).values({ phone, code, expiresAt: new Date(Date.now() + 10 * 60 * 1000) });

  const sid = process.env.TWILIO_ACCOUNT_SID, token = process.env.TWILIO_AUTH_TOKEN, from = process.env.TWILIO_FROM_NUMBER;
  if (sid && token && from) {
    const body = new URLSearchParams({ To: `+91${phone}`, From: from, Body: `Your Nutrawell login code is ${code}. It expires in 10 minutes.` });
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: { Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    if (!res.ok) console.error("Twilio send failed", res.status, await res.text());
    return { shown: demoMode() ? code : null };
  }
  if (!demoMode()) console.warn("No SMS provider configured and DEMO_MODE=false: OTP cannot be delivered.");
  return { shown: demoMode() ? code : null };
}

export async function checkOtp(phone: string, code: string): Promise<boolean> {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(t.otpCodes)
    .where(and(eq(t.otpCodes.phone, phone), eq(t.otpCodes.used, false), gt(t.otpCodes.expiresAt, new Date())))
    .orderBy(desc(t.otpCodes.id))
    .limit(1);
  if (!row || row.code !== code.trim()) return false;
  await db.update(t.otpCodes).set({ used: true }).where(eq(t.otpCodes.id, row.id));
  return true;
}

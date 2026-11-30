// Business rules shared by every page. Numbers match the launch financial model.
export const FEES = {
  consultTakeRate: 0.1, // Nutrawell keeps 10% of each paid consultation
  creatorProductCommission: 0.05, // creator earns 5% on products bought from their prescription
  affiliateCommission: 0.05, // Nutrawell earns 5% on partner-fulfilled (affiliate) items
  premiumPrice: 199, // client premium, per 30 days
  premiumDays: 30,
  shelfPrice: 10000, // brand featured shelf, per 30 days
  shelfDays: 30,
  proPlanPrice: 999, // professional platform plan, per 30 days
  referralReward: 2000, // paid to a creator when a referred creator completes a first consult
};

export const CATEGORIES: Record<string, string> = {
  whey: "Whey protein",
  "plant-protein": "Plant protein",
  "vitamin-d": "Vitamin D3",
  "omega-3": "Omega-3",
  multivitamin: "Multivitamin",
  creatine: "Creatine",
  fibre: "Fibre",
  electrolytes: "Electrolytes",
};

export function inr(n: number): string {
  return "₹" + Math.round(n).toLocaleString("en-IN");
}

const TZ = "Asia/Kolkata";

export function todayIST(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export function istTime(day: string, hhmm: string): Date {
  return new Date(`${day}T${hhmm}:00+05:30`);
}

export function fmtDateTime(d: Date): string {
  return new Intl.DateTimeFormat("en-IN", { timeZone: TZ, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(d);
}

export function fmtDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d + "T12:00:00+05:30") : d;
  return new Intl.DateTimeFormat("en-IN", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" }).format(date);
}

export function fmtTime(d: Date): string {
  return new Intl.DateTimeFormat("en-IN", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(d);
}

export function dayOf(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * 86400000);
}

export function isPremium(user: { premiumUntil: Date | null }): boolean {
  return !!user.premiumUntil && user.premiumUntil.getTime() > Date.now();
}

export function compactNumber(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, "") + "M";
  if (n >= 1_000) return Math.round(n / 1_000) + "K";
  return String(n);
}

export function demoMode(): boolean {
  return (process.env.DEMO_MODE ?? "true") !== "false";
}

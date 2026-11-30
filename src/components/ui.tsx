import Link from "next/link";
import type { ReactNode } from "react";

export function Page({ children, narrow }: { children: ReactNode; narrow?: boolean }) {
  return <main className={`mx-auto w-full ${narrow ? "max-w-3xl" : "max-w-6xl"} px-4 pb-16 pt-8 sm:px-6`}>{children}</main>;
}

export function PageTitle({ eyebrow, title, sub, action }: { eyebrow?: string; title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="h1 text-balance">{title}</h1>
        {sub && <p className="mt-2 max-w-2xl text-ink-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = "", title, action }: { children: ReactNode; className?: string; title?: string; action?: ReactNode }) {
  return (
    <section className={`card p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="h2">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint, dark }: { label: string; value: ReactNode; hint?: ReactNode; dark?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 ${dark ? "bg-forest text-cream" : "card"}`}>
      <p className={`text-xs font-semibold uppercase tracking-wider ${dark ? "text-cream/70" : "text-ink-muted"}`}>{label}</p>
      <p className={`tabular mt-1 text-2xl font-bold ${dark ? "text-gold" : "text-forest"}`}>{value}</p>
      {hint && <p className={`mt-0.5 text-xs ${dark ? "text-cream/70" : "text-ink-muted"}`}>{hint}</p>}
    </div>
  );
}

const STATUS: Record<string, string> = {
  confirmed: "bg-forest-50 text-forest",
  completed: "bg-forest text-cream",
  paid: "bg-forest-50 text-forest",
  shipped: "bg-forest-50 text-forest",
  delivered: "bg-forest text-cream",
  pending_payment: "bg-gold-soft text-gold-deep",
  refund_requested: "bg-gold-soft text-gold-deep",
  refunded: "bg-line text-ink-muted",
  cancelled: "bg-line text-ink-muted",
  open: "bg-gold-soft text-gold-deep",
  resolved: "bg-forest-50 text-forest",
  failed: "bg-red-50 text-red-700",
};

export function StatusPill({ status }: { status: string }) {
  return <span className={`pill ${STATUS[status] ?? "bg-line text-ink"}`}>{status.replace(/_/g, " ")}</span>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-sage/40 bg-forest-50/40 p-6 text-center">
      <p className="font-semibold text-forest">{title}</p>
      {children && <div className="mt-1 text-sm text-ink-muted">{children}</div>}
    </div>
  );
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" | "ok" }) {
  const cls = tone === "warn" ? "bg-gold-soft text-gold-deep border-gold/40" : tone === "ok" ? "bg-forest-50 text-forest border-sage/30" : "bg-white text-ink border-line";
  return <div className={`mb-6 rounded-xl border px-4 py-3 text-sm ${cls}`}>{children}</div>;
}

export function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  const initials = name.replace(/^(Dt\.|Dr\.)\s*/, "").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span className="grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-sage to-forest font-display text-cream" style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {initials}
    </span>
  );
}

export function ProductTile({ name, category }: { name: string; category: string }) {
  const hue: Record<string, string> = { whey: "from-[#E8D6AE] to-[#D6AD60]", "plant-protein": "from-[#CFE3D6] to-[#3F8064]", "vitamin-d": "from-[#F6ECD7] to-[#E2B85C]", "omega-3": "from-[#D9E6EE] to-[#5D8AA8]", multivitamin: "from-[#F3DCD6] to-[#C47A65]", creatine: "from-[#E5E5E0] to-[#8C9A92]", fibre: "from-[#E6EFE9] to-[#9CC3AE]", electrolytes: "from-[#DCEAF3] to-[#6FA3C7]" };
  return (
    <div className={`grid aspect-[4/3] place-items-center rounded-xl bg-gradient-to-br ${hue[category] ?? "from-cream to-line"}`}>
      <span className="px-3 text-center font-display text-lg font-semibold leading-tight text-forest/80">{name.split(" ").slice(0, 2).join(" ")}</span>
    </div>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="font-semibold text-sage underline-offset-4 hover:underline">{children}</Link>;
}

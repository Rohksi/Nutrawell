import Link from "next/link";
import Image from "next/image";
import { getUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";

const NAV: Record<string, [string, string][]> = {
  guest: [["/experts", "Experts"], ["/shop", "Shop"], ["/for-creators", "For creators"], ["/for-brands", "For brands"]],
  client: [["/me", "Today"], ["/me/track", "Track"], ["/me/bookings", "Consults"], ["/shop", "Shop"], ["/me/record", "Health record"], ["/me/orders", "Orders"], ["/me/support", "Help"]],
  pro: [["/pro", "Dashboard"], ["/pro/availability", "Availability"], ["/pro/clients", "Clients"], ["/pro/earnings", "Earnings"]],
  brand: [["/brand", "Dashboard"], ["/brand/products", "Products"], ["/shop", "Storefront"]],
  admin: [["/admin", "Overview"], ["/admin/verify", "Verify"], ["/admin/support", "Support & refunds"], ["/shop", "Shop"]],
};

export async function Header() {
  const user = await getUser();
  const nav = NAV[user?.role ?? "guest"];
  return (
    <header className="sticky top-0 z-30 border-b border-forest-600 bg-forest text-cream">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <Image src="/emblem.png" alt="" width={34} height={34} className="brightness-0 invert-[.96]" />
          <span className="font-display text-xl font-semibold tracking-wide">Nutrawell</span>
        </Link>
        <nav className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto text-sm sm:order-none sm:w-auto sm:flex-1">
          {nav.map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap rounded-full px-3 py-1.5 text-cream/85 hover:bg-forest-600 hover:text-cream">
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              {user.role === "client" && <Link href="/me/cart" className="rounded-full px-3 py-1.5 text-sm text-cream/85 hover:bg-forest-600">Cart</Link>}
              <span className="hidden text-sm text-cream/70 md:inline">{user.name || user.phone}</span>
              <form action={logout}>
                <button className="rounded-full border border-cream/30 px-3.5 py-1.5 text-xs font-semibold hover:bg-forest-600">Log out</button>
              </form>
            </>
          ) : (
            <Link href="/login" className="rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-forest">Log in</Link>
          )}
        </div>
      </div>
    </header>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const mainLinks = [
  { href: "/", label: "Dashboard", mark: "D" },
  { href: "/products", label: "Products", mark: "P" },
  { href: "/customers", label: "Customers", mark: "C" },
  { href: "/subscriptions", label: "Subscriptions", mark: "S" },
  { href: "/invoices", label: "Invoices", mark: "I" },
  { href: "/payments", label: "Payments", mark: "$" },
  { href: "/dunning", label: "Dunning", mark: "!" },
  { href: "/portal", label: "Portal", mark: "O" },
  { href: "/users", label: "Team", mark: "M" },
];

const advancedLinks = [
  { href: "/quotes", label: "Quotes", mark: "Q" },
  { href: "/coupons", label: "Coupons", mark: "%" },
  { href: "/tax", label: "Tax", mark: "T" },
  { href: "/usage", label: "Usage", mark: "U" },
  { href: "/accounting", label: "Accounting", mark: "A" },
  { href: "/revenue", label: "Revenue", mark: "R" },
];

function NavSection({
  title,
  links,
  pathname,
}: {
  title: string;
  links: Array<{ href: string; label: string; mark: string }>;
  pathname: string;
}) {
  return (
    <div className="space-y-1">
      <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
        {title}
      </p>
      {links.map((link) => {
        const active =
          link.href === "/"
            ? pathname === "/"
            : pathname === link.href || pathname.startsWith(`${link.href}/`);

        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-[var(--navy)] text-white shadow-sm"
                : "text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--navy)]"
            }`}
          >
            <span
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-semibold ${
                active ? "bg-white/15" : "bg-[var(--surface)] text-[var(--muted)]"
              }`}
            >
              {link.mark}
            </span>
            {link.label}
          </Link>
        );
      })}
    </div>
  );
}

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="mt-8 space-y-6">
      <NavSection title="Main Menu" links={mainLinks} pathname={pathname} />
      <NavSection title="Advanced" links={advancedLinks} pathname={pathname} />
    </nav>
  );
}

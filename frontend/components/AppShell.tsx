import Link from "next/link";
import { HeaderPanels } from "./HeaderPanels";
import { ProfileMenu } from "./ProfileMenu";
import { SidebarNav } from "./SidebarNav";

export function AppShell({
  title,
  subtitle = "Browse and manage billing operations",
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        <aside className="flex w-[220px] shrink-0 flex-col border-r border-[var(--line)] bg-[var(--sidebar)] lg:w-[260px]">
          <div className="flex h-full flex-col px-4 py-6 lg:px-5">
            <div className="flex items-center gap-3 px-1">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--navy)] text-sm font-bold text-white">
                CB
              </div>
              <div>
                <p className="text-base font-semibold tracking-tight">
                  Chilly Billy
                </p>
                <p className="text-xs text-[var(--muted)]">Billing OS</p>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              <SidebarNav />
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="border-b border-[var(--line)] bg-white px-5 py-3.5 lg:px-6">
            <div className="flex items-center gap-3 lg:gap-5">
              <div className="flex min-w-0 shrink-0 items-center gap-3">
                <button
                  type="button"
                  aria-label="Toggle menu"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)] text-[var(--navy)]"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path
                      d="M4 7h16M4 12h16M4 17h16"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
                <h1 className="truncate text-xl font-semibold tracking-tight text-[var(--navy)] lg:text-2xl">
                  {title}
                </h1>
              </div>

              <div className="relative mx-auto hidden min-w-0 flex-1 max-w-xl md:block">
                <input
                  className="input rounded-full border-transparent bg-[var(--surface)] pl-4 pr-10"
                  placeholder="Search here..."
                  aria-label="Search"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                    <path
                      d="M20 20l-3.5-3.5"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </div>

              <div className="ml-auto flex shrink-0 items-center gap-2.5 lg:gap-3">
                <HeaderPanels />

                {action ?? (
                  <Link href="/invoices/new" className="btn btn-outline whitespace-nowrap">
                    + New invoice
                  </Link>
                )}

                <div className="border-l border-[var(--line)] pl-2.5 lg:pl-3">
                  <ProfileMenu />
                </div>
              </div>
            </div>
            {subtitle ? (
              <p className="mt-2 pl-[3.25rem] text-sm text-[var(--muted)]">{subtitle}</p>
            ) : null}
          </header>

          <main className="flex-1 px-6 py-6">{children}</main>
        </div>
      </div>
    </div>
  );
}

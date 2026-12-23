export const dynamic = "force-dynamic";

import Link from "next/link";
import { AppShell } from "../components/AppShell";
import { AuthRequired } from "../components/AuthRequired";
import { money } from "../lib/api";
import { serverGet } from "../lib/server-api";

type Account = { id: string; name: string; slug: string };
type Overview = {
  customers: number;
  activeSubscriptions: number;
  pastDueSubscriptions: number;
  openInvoiceCount: number;
  paidInvoiceCents: number;
  mrrCents: number;
};

export default async function DashboardPage() {
  try {
    const accounts = await serverGet<Account[]>("/accounts");
    const account = accounts[0];
    if (!account) {
      return (
        <AppShell title="Dashboard">
          <div className="panel p-6">No accounts found.</div>
        </AppShell>
      );
    }

    const overview = await serverGet<Overview>(
      `/analytics/overview?accountId=${account.id}`,
    );

    const cards = [
      { label: "Customers", value: overview.customers, tone: "navy" },
      {
        label: "Active subscriptions",
        value: overview.activeSubscriptions,
        tone: "navy",
      },
      {
        label: "Past due",
        value: overview.pastDueSubscriptions,
        tone: "warn",
      },
      { label: "MRR", value: money(overview.mrrCents), tone: "accent" },
      {
        label: "Open invoices",
        value: overview.openInvoiceCount,
        tone: "navy",
      },
      {
        label: "Paid revenue",
        value: money(overview.paidInvoiceCents),
        tone: "success",
      },
    ];

    return (
      <AppShell
        title="Dashboard"
        subtitle={`Working in ${account.name} (${account.slug})`}
        action={
          <Link href="/subscriptions" className="btn">
            Create subscription
          </Link>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => (
            <div key={card.label} className="stat-card">
              <p className="text-sm text-[var(--muted)]">{card.label}</p>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-[var(--navy)]">
                {card.value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="panel p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[var(--navy)]">
                Quick actions
              </h3>
              <span className="badge">Ops</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/customers" className="btn">
                Manage customers
              </Link>
              <Link href="/invoices" className="btn btn-secondary">
                Review invoices
              </Link>
              <Link href="/quotes" className="btn btn-secondary">
                Create quote
              </Link>
            </div>
          </div>
          <div className="panel p-5">
            <h3 className="text-lg font-semibold text-[var(--navy)]">
              Workspace health
            </h3>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Track MRR, recover past-due subscriptions, and keep revenue
              recognition schedules current from one control plane.
            </p>
            <div className="mt-4 flex gap-2">
              <span className="badge badge-success">Billing live</span>
              <span className="badge badge-warn">
                {overview.pastDueSubscriptions} past due
              </span>
            </div>
          </div>
        </div>
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Dashboard">
        <AuthRequired />
      </AppShell>
    );
  }
}

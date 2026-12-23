export const dynamic = "force-dynamic";

import Link from "next/link";
import { AppShell } from "../../components/AppShell";
import { AuthRequired } from "../../components/AuthRequired";
import { type InboxSummary } from "../../lib/api";
import { serverGet } from "../../lib/server-api";

type Account = { id: string };

function formatWhen(value: string) {
  return new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default async function NotificationsPage() {
  try {
    const accounts = await serverGet<Account[]>("/accounts");
    const account = accounts[0];
    const summary = account
      ? await serverGet<InboxSummary>(`/inbox/summary?accountId=${account.id}`)
      : null;
    const notifications = summary?.notifications ?? [];

    return (
      <AppShell
        title="Notifications"
        subtitle="Past-due subscriptions, open invoices, and payment failures"
        action={<span className="badge">{notifications.length} alerts</span>}
      >
        <div className="panel overflow-hidden">
          <div className="border-b border-[var(--line)] px-5 py-4">
            <h3 className="text-lg font-semibold text-[var(--navy)]">
              Billing alerts
            </h3>
            <p className="text-sm text-[var(--muted)]">
              Live signals from invoices, dunning, and card declines.
            </p>
          </div>
          <div className="divide-y divide-[var(--line)]">
            {notifications.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="flex items-start justify-between gap-4 px-5 py-4 transition hover:bg-[var(--surface)]"
              >
                <div>
                  <p className="font-semibold text-[var(--navy)]">{item.title}</p>
                  <p className="mt-1 text-sm text-[var(--muted)]">{item.body}</p>
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    {formatWhen(item.createdAt)}
                  </p>
                </div>
                <span
                  className={`mt-1 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase ${
                    item.tone === "danger"
                      ? "bg-red-50 text-red-600"
                      : item.tone === "warn"
                        ? "bg-orange-50 text-orange-600"
                        : "bg-[var(--accent-soft)] text-[var(--accent)]"
                  }`}
                >
                  {item.type.replaceAll("_", " ")}
                </span>
              </Link>
            ))}
            {notifications.length === 0 && (
              <p className="px-5 py-8 text-sm text-[var(--muted)]">
                No notifications yet.
              </p>
            )}
          </div>
        </div>
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Notifications">
        <AuthRequired />
      </AppShell>
    );
  }
}

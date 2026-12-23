"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api, money, type Invoice } from "../../lib/api";

type Filter = "ALL" | "OPEN" | "PAID" | "DRAFT" | "VOID";

function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function statusClass(status: string) {
  if (status === "PAID") return "badge badge-success";
  if (status === "OPEN" || status === "DRAFT") return "badge badge-warn";
  if (status === "VOID" || status === "UNCOLLECTIBLE") return "badge";
  return "badge";
}

function initials(name?: string | null, email?: string | null) {
  const source = name || email || "?";
  return source
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function InvoiceList({ invoices }: { invoices: Invoice[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === "ALL") return invoices;
    return invoices.filter((invoice) => invoice.status === filter);
  }, [filter, invoices]);

  const stats = useMemo(() => {
    const open = invoices.filter((i) => i.status === "OPEN").length;
    const paid = invoices.filter((i) => i.status === "PAID").length;
    const draft = invoices.filter((i) => i.status === "DRAFT").length;
    const pendingCents = invoices
      .filter((i) => i.status === "OPEN")
      .reduce((sum, i) => sum + i.totalCents, 0);
    return { open, paid, draft, pendingCents, total: invoices.length };
  }, [invoices]);

  async function remind(invoiceId: string) {
    setBusyId(invoiceId);
    setMessage(null);
    try {
      await api.sendInvoiceReminder(invoiceId);
      setMessage("Reminder sent");
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Reminder failed");
    } finally {
      setBusyId(null);
    }
  }

  const filters: Array<{ id: Filter; label: string }> = [
    { id: "ALL", label: "All" },
    { id: "OPEN", label: "Pending" },
    { id: "PAID", label: "Paid" },
    { id: "DRAFT", label: "Draft" },
    { id: "VOID", label: "Void" },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total invoices" value={String(stats.total)} tone="navy" />
        <StatCard label="Pending" value={String(stats.open)} tone="warn" />
        <StatCard label="Paid" value={String(stats.paid)} tone="success" />
        <StatCard
          label="Open balance"
          value={money(stats.pendingCents)}
          tone="accent"
        />
      </div>

      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-4">
          <div>
            <h3 className="text-lg font-semibold text-[var(--navy)]">
              Payment history
            </h3>
            <p className="text-sm text-[var(--muted)]">
              Browse invoices and run View, PDF, or reminder actions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  filter === item.id
                    ? "bg-[var(--navy)] text-white"
                    : "bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--navy)]"
                }`}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {message && (
          <p className="border-b border-[var(--line)] px-5 py-2 text-xs text-[var(--muted)]">
            {message}
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-sm">
            <thead className="bg-[var(--surface)] text-[var(--muted)]">
              <tr>
                <th className="px-5 py-3 font-medium">Invoice</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Recipient</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((invoice) => {
                const pending =
                  invoice.status === "OPEN" || invoice.status === "DRAFT";
                return (
                  <tr
                    key={invoice.id}
                    className="border-t border-[var(--line)] hover:bg-[var(--surface)]/70"
                  >
                    <td className="px-5 py-4 font-semibold text-[var(--navy)]">
                      {invoice.number}
                    </td>
                    <td className="px-4 py-4 text-[var(--muted)]">
                      {formatDate(invoice.createdAt)}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent)]">
                          {initials(
                            invoice.customer?.name,
                            invoice.customer?.email,
                          )}
                        </div>
                        <span className="font-medium text-[var(--navy)]">
                          {invoice.customer?.name ||
                            invoice.customer?.email ||
                            "—"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-[var(--muted)]">
                      {invoice.customer?.email || "—"}
                    </td>
                    <td className="px-4 py-4 font-semibold text-[var(--navy)]">
                      {money(invoice.totalCents, invoice.currency)}
                    </td>
                    <td className="px-4 py-4">
                      <span className={statusClass(invoice.status)}>
                        {invoice.status === "OPEN" ? "Pending" : invoice.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <Link
                          href={`/invoices/${invoice.id}`}
                          className="btn btn-secondary !px-3 !py-2 text-xs"
                        >
                          View
                        </Link>
                        <Link
                          href={`/invoices/${invoice.id}?export=pdf`}
                          className="btn btn-navy !px-3 !py-2 text-xs"
                        >
                          PDF
                        </Link>
                        {pending && invoice.status === "OPEN" && (
                          <button
                            type="button"
                            className="btn !px-3 !py-2 text-xs"
                            disabled={busyId === invoice.id}
                            onClick={() => remind(invoice.id)}
                          >
                            {busyId === invoice.id
                              ? "Sending..."
                              : "Send reminder"}
                          </button>
                        )}
                        {invoice.status === "DRAFT" && (
                          <button
                            type="button"
                            className="btn !px-3 !py-2 text-xs"
                            disabled={busyId === invoice.id}
                            onClick={async () => {
                              setBusyId(invoice.id);
                              try {
                                await api.issueInvoice(invoice.id);
                                router.refresh();
                              } finally {
                                setBusyId(null);
                              }
                            }}
                          >
                            Issue
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-[var(--muted)]"
                  >
                    No invoices match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "navy" | "warn" | "success" | "accent";
}) {
  const toneClass =
    tone === "warn"
      ? "from-[#fff4ec] to-white"
      : tone === "success"
        ? "from-[#ecfdf5] to-white"
        : tone === "accent"
          ? "from-[var(--accent-soft)] to-white"
          : "from-[var(--surface)] to-white";

  return (
    <div
      className={`rounded-[1.25rem] border border-[var(--line)] bg-gradient-to-br ${toneClass} p-4 shadow-[0_10px_24px_rgba(27,37,89,0.04)]`}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-[var(--navy)]">
        {value}
      </p>
    </div>
  );
}

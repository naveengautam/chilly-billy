export const dynamic = "force-dynamic";

import { AppShell } from "../../components/AppShell";
import { AuthRequired } from "../../components/AuthRequired";
import { money, type Invoice } from "../../lib/api";
import { serverGet } from "../../lib/server-api";
import { ExportButton } from "./ExportButton";

type Account = { id: string };
type ExportRow = {
  id: string;
  provider: string;
  status: string;
  exportedAt?: string | null;
  invoice?: { number: string; totalCents: number; currency: string } | null;
};

export default async function AccountingPage() {
  try {
    const accounts = await serverGet<Account[]>("/accounts");
    const account = accounts[0];
    const [invoices, exports] = account
      ? await Promise.all([
          serverGet<Invoice[]>(`/invoices?accountId=${account.id}`),
          serverGet<ExportRow[]>("/accounting/exports"),
        ])
      : [[], []];

    const paid = invoices.filter((invoice) => invoice.status === "PAID");

    return (
      <AppShell
        title="Accounting Sync"
        subtitle="QuickBooks / Xero-ready exports"
        action={<span className="badge">{exports.length} exports</span>}
      >
        <div className="panel p-5">
          <h3 className="text-lg font-semibold text-[var(--navy)]">
            Export paid invoices
          </h3>
          <div className="mt-3 space-y-3">
            {paid.map((invoice) => (
              <div
                key={invoice.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3"
              >
                <div>
                  <p className="font-medium text-[var(--navy)]">{invoice.number}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {money(invoice.totalCents, invoice.currency)}
                  </p>
                </div>
                <ExportButton invoiceId={invoice.id} />
              </div>
            ))}
            {paid.length === 0 && (
              <p className="text-sm text-[var(--muted)]">No paid invoices yet.</p>
            )}
          </div>
        </div>

        <div className="mt-4 table-wrap">
          <table>
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Provider</th>
                <th>Status</th>
                <th>Exported</th>
              </tr>
            </thead>
            <tbody>
              {exports.map((row) => (
                <tr key={row.id}>
                  <td className="font-medium">{row.invoice?.number || "—"}</td>
                  <td>{row.provider}</td>
                  <td>
                    <span className="badge">{row.status}</span>
                  </td>
                  <td className="text-[var(--muted)]">
                    {row.exportedAt
                      ? new Date(row.exportedAt).toLocaleString()
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {exports.length === 0 && (
            <p className="p-6 text-sm text-[var(--muted)]">No exports yet.</p>
          )}
        </div>
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Accounting Sync">
        <AuthRequired />
      </AppShell>
    );
  }
}

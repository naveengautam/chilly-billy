export const dynamic = "force-dynamic";

import Link from "next/link";
import { AppShell } from "../../components/AppShell";
import { AuthRequired } from "../../components/AuthRequired";
import { type Customer } from "../../lib/api";
import { serverGet } from "../../lib/server-api";

type Account = { id: string };

function termsLabel(value?: string) {
  switch (value) {
    case "DUE_ON_RECEIPT":
      return "Due on receipt";
    case "NET_7":
      return "Net 7";
    case "NET_15":
      return "Net 15";
    case "NET_30":
      return "Net 30";
    case "NET_45":
      return "Net 45";
    case "NET_60":
      return "Net 60";
    default:
      return value || "—";
  }
}

export default async function CustomersPage() {
  try {
    const accounts = await serverGet<Account[]>("/accounts");
    const account = accounts[0];
    const customers = account
      ? await serverGet<Customer[]>(`/customers?accountId=${account.id}`)
      : [];

    return (
      <AppShell
        title="Customers"
        subtitle="Directory of billing contacts and companies"
        action={
          <Link href="/customers/new" className="btn btn-outline">
            + New customer
          </Link>
        }
      >
        <div className="panel overflow-hidden">
          <div className="border-b border-[var(--line)] px-5 py-4">
            <h3 className="text-lg font-semibold text-[var(--navy)]">
              Customer directory
            </h3>
            <p className="text-sm text-[var(--muted)]">
              Names, emails, currency, and payment terms for invoicing.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <thead className="bg-[var(--surface)] text-[var(--muted)]">
                <tr>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Company</th>
                  <th className="px-4 py-3 font-medium">Currency</th>
                  <th className="px-4 py-3 font-medium">Terms</th>
                  <th className="px-4 py-3 font-medium">Reference</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr
                    key={customer.id}
                    className="border-t border-[var(--line)] hover:bg-[var(--surface)]/70"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent)]">
                          {(customer.name || customer.email)
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-[var(--navy)]">
                            {customer.name}
                          </p>
                          <p className="text-xs text-[var(--muted)]">
                            {customer.phone || "No phone"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-[var(--muted)]">
                      {customer.email}
                    </td>
                    <td className="px-4 py-4">
                      {customer.companyName || "—"}
                    </td>
                    <td className="px-4 py-4 uppercase">
                      {customer.currency || "usd"}
                    </td>
                    <td className="px-4 py-4">
                      {termsLabel(customer.paymentTerms)}
                    </td>
                    <td className="px-4 py-4 font-mono text-xs text-[var(--muted)]">
                      {customer.externalRef || customer.id.slice(0, 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {customers.length === 0 && (
              <div className="space-y-3 p-6">
                <p className="text-sm text-[var(--muted)]">No customers yet.</p>
                <Link href="/customers/new" className="btn">
                  Create customer
                </Link>
              </div>
            )}
          </div>
        </div>
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Customers">
        <AuthRequired />
      </AppShell>
    );
  }
}

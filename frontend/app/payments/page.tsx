export const dynamic = "force-dynamic";

import Link from "next/link";
import { AppShell } from "../../components/AppShell";
import { AuthRequired } from "../../components/AuthRequired";
import { money, type Payment } from "../../lib/api";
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

export default async function PaymentsPage() {
  try {
    const accounts = await serverGet<Account[]>("/accounts");
    const account = accounts[0];
    const payments = account
      ? await serverGet<Payment[]>(`/payments?accountId=${account.id}`)
      : [];

    const succeededCents = payments
      .filter((payment) => payment.status === "SUCCEEDED")
      .reduce((sum, payment) => sum + payment.amountCents, 0);
    const pendingCents = payments
      .filter((payment) => payment.status === "PENDING")
      .reduce((sum, payment) => sum + payment.amountCents, 0);
    const failed = payments.filter((payment) => payment.status === "FAILED");

    return (
      <AppShell
        title="Payments"
        subtitle="Cards, bank charges, and checkout attempts"
        action={<span className="badge">{payments.length} records</span>}
      >
        <div className="mb-5 grid gap-4 md:grid-cols-3">
          <div className="panel p-5">
            <p className="text-sm text-[var(--muted)]">Collected</p>
            <p className="mt-2 text-2xl font-semibold text-[var(--navy)]">
              {money(succeededCents)}
            </p>
          </div>
          <div className="panel p-5">
            <p className="text-sm text-[var(--muted)]">Pending</p>
            <p className="mt-2 text-2xl font-semibold text-[var(--navy)]">
              {money(pendingCents)}
            </p>
          </div>
          <div className="panel p-5">
            <p className="text-sm text-[var(--muted)]">Failed</p>
            <p className="mt-2 text-2xl font-semibold text-[var(--navy)]">
              {failed.length}
            </p>
          </div>
        </div>

        <div className="panel overflow-hidden">
          <div className="border-b border-[var(--line)] px-5 py-4">
            <h3 className="text-lg font-semibold text-[var(--navy)]">
              Payment history
            </h3>
            <p className="text-sm text-[var(--muted)]">
              Wallet activity from Stripe checkout and manual mark-paid flows.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <thead className="bg-[var(--surface)] text-[var(--muted)]">
                <tr>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Invoice</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Provider</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr
                    key={payment.id}
                    className="border-t border-[var(--line)] hover:bg-[var(--surface)]/70"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[var(--navy)]">
                        {payment.customer?.name ||
                          payment.customer?.email ||
                          "Customer"}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        {payment.failureReason || payment.providerPaymentId || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      {payment.invoice?.id ? (
                        <Link
                          href={`/invoices/${payment.invoice.id}`}
                          className="font-medium text-[var(--accent)] hover:underline"
                        >
                          {payment.invoice.number}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-4 font-semibold">
                      {money(payment.amountCents, payment.currency)}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`badge ${
                          payment.status === "SUCCEEDED"
                            ? "badge-success"
                            : payment.status === "FAILED"
                              ? "badge-warn"
                              : ""
                        }`}
                      >
                        {payment.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 uppercase text-[var(--muted)]">
                      {payment.provider}
                    </td>
                    <td className="px-4 py-4 text-[var(--muted)]">
                      {formatWhen(payment.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {payments.length === 0 && (
              <p className="px-5 py-8 text-sm text-[var(--muted)]">
                No payments yet.
              </p>
            )}
          </div>
        </div>
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Payments">
        <AuthRequired />
      </AppShell>
    );
  }
}

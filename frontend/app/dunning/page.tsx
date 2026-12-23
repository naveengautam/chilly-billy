export const dynamic = "force-dynamic";

import Link from "next/link";
import { AppShell } from "../../components/AppShell";
import { AuthRequired } from "../../components/AuthRequired";
import { money, type DunningJob } from "../../lib/api";
import { serverGet } from "../../lib/server-api";
import { ProcessDunningButton } from "./ProcessButton";

type Account = { id: string };

function formatWhen(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default async function DunningPage() {
  try {
    const accounts = await serverGet<Account[]>("/accounts");
    const account = accounts[0];
    const jobs = account
      ? await serverGet<DunningJob[]>(`/dunning?accountId=${account.id}`)
      : [];

    const active = jobs.filter((job) =>
      ["PENDING", "RETRYING"].includes(job.status),
    );

    return (
      <AppShell
        title="Dunning"
        subtitle="Retry failed subscription payments"
        action={<ProcessDunningButton />}
      >
        <div className="mb-5 grid gap-4 md:grid-cols-3">
          <div className="panel p-5">
            <p className="text-sm text-[var(--muted)]">Active jobs</p>
            <p className="mt-2 text-2xl font-semibold text-[var(--navy)]">
              {active.length}
            </p>
          </div>
          <div className="panel p-5">
            <p className="text-sm text-[var(--muted)]">Recovered</p>
            <p className="mt-2 text-2xl font-semibold text-[var(--navy)]">
              {jobs.filter((job) => job.status === "RECOVERED").length}
            </p>
          </div>
          <div className="panel p-5">
            <p className="text-sm text-[var(--muted)]">Failed</p>
            <p className="mt-2 text-2xl font-semibold text-[var(--navy)]">
              {jobs.filter((job) => job.status === "FAILED").length}
            </p>
          </div>
        </div>

        <div className="panel overflow-hidden">
          <div className="border-b border-[var(--line)] px-5 py-4">
            <h3 className="text-lg font-semibold text-[var(--navy)]">
              Retry queue
            </h3>
            <p className="text-sm text-[var(--muted)]">
              Basic dunning from the MVP scope — enqueue and process payment retries.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left text-sm">
              <thead className="bg-[var(--surface)] text-[var(--muted)]">
                <tr>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Invoice</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Attempts</th>
                  <th className="px-4 py-3 font-medium">Next retry</th>
                  <th className="px-4 py-3 font-medium">Last error</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr
                    key={job.id}
                    className="border-t border-[var(--line)] hover:bg-[var(--surface)]/70"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[var(--navy)]">
                        {job.customer?.name || job.customer?.email || "Customer"}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        Updated {formatWhen(job.updatedAt)}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      {job.invoice?.id ? (
                        <Link
                          href={`/invoices/${job.invoice.id}`}
                          className="font-medium text-[var(--accent)] hover:underline"
                        >
                          {job.invoice.number}
                          {typeof job.invoice.totalCents === "number"
                            ? ` · ${money(job.invoice.totalCents, job.invoice.currency)}`
                            : ""}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`badge ${
                          job.status === "RECOVERED"
                            ? "badge-success"
                            : job.status === "FAILED"
                              ? "badge-warn"
                              : ""
                        }`}
                      >
                        {job.status}
                      </span>
                    </td>
                    <td className="px-4 py-4">{job.attemptCount}</td>
                    <td className="px-4 py-4 text-[var(--muted)]">
                      {formatWhen(job.nextRetryAt)}
                    </td>
                    <td className="px-4 py-4 text-[var(--muted)]">
                      {job.lastError || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {jobs.length === 0 && (
              <p className="px-5 py-8 text-sm text-[var(--muted)]">
                No dunning jobs yet.
              </p>
            )}
          </div>
        </div>
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Dunning">
        <AuthRequired />
      </AppShell>
    );
  }
}

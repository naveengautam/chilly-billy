export const dynamic = "force-dynamic";

import { AppShell } from "../../components/AppShell";
import { AuthRequired } from "../../components/AuthRequired";
import { money } from "../../lib/api";
import { serverGet } from "../../lib/server-api";
import { RecognizeButton } from "./RecognizeButton";

type DeferredReport = {
  scheduleCount: number;
  deferredCents: number;
  recognizedCents: number;
  schedules: Array<{
    id: string;
    status: string;
    totalCents: number;
    recognizedCents: number;
    remainingCents: number;
    invoice?: { number: string; currency: string };
  }>;
};

export default async function RevenuePage() {
  try {
    const report = await serverGet<DeferredReport>("/revenue/deferred");

    return (
      <AppShell
        title="Revenue Recognition"
        subtitle="Deferred schedules and recognized amounts"
        action={<RecognizeButton />}
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="stat-card">
            <p className="text-sm text-[var(--muted)]">Deferred</p>
            <p className="mt-3 text-3xl font-semibold text-[var(--navy)]">
              {money(report.deferredCents)}
            </p>
          </div>
          <div className="stat-card">
            <p className="text-sm text-[var(--muted)]">Recognized</p>
            <p className="mt-3 text-3xl font-semibold text-[var(--navy)]">
              {money(report.recognizedCents)}
            </p>
          </div>
          <div className="stat-card">
            <p className="text-sm text-[var(--muted)]">Schedules</p>
            <p className="mt-3 text-3xl font-semibold text-[var(--navy)]">
              {report.scheduleCount}
            </p>
          </div>
        </div>

        <div className="mt-4 table-wrap">
          <table>
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Status</th>
                <th>Total</th>
                <th>Recognized</th>
                <th>Remaining</th>
              </tr>
            </thead>
            <tbody>
              {report.schedules.map((schedule) => (
                <tr key={schedule.id}>
                  <td className="font-medium">
                    {schedule.invoice?.number || schedule.id}
                  </td>
                  <td>
                    <span className="badge">{schedule.status}</span>
                  </td>
                  <td>{money(schedule.totalCents)}</td>
                  <td>{money(schedule.recognizedCents)}</td>
                  <td>{money(schedule.remainingCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {report.schedules.length === 0 && (
            <p className="p-6 text-sm text-[var(--muted)]">
              No recognition schedules yet.
            </p>
          )}
        </div>
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Revenue Recognition">
        <AuthRequired />
      </AppShell>
    );
  }
}

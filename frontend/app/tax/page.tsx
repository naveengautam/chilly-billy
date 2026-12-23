export const dynamic = "force-dynamic";

import { AppShell } from "../../components/AppShell";
import { AuthRequired } from "../../components/AuthRequired";
import { type TaxRate } from "../../lib/api";
import { serverGet } from "../../lib/server-api";
import { TaxForm } from "./TaxForm";

type Account = { id: string };

export default async function TaxPage() {
  try {
    const accounts = await serverGet<Account[]>("/accounts");
    const account = accounts[0];
    const taxRates = account
      ? await serverGet<TaxRate[]>(`/tax-rates?accountId=${account.id}`)
      : [];

    return (
      <AppShell
        title="Tax Rates"
        subtitle="Inclusive and exclusive rates"
        action={<span className="badge">{taxRates.length} rates</span>}
      >
        {account && <TaxForm accountId={account.id} />}
        <div className="mt-4 table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Percentage</th>
                <th>Mode</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {taxRates.map((rate) => (
                <tr key={rate.id}>
                  <td className="font-medium">{rate.name}</td>
                  <td>{rate.percentage}%</td>
                  <td>{rate.inclusive ? "Inclusive" : "Exclusive"}</td>
                  <td>
                    <span
                      className={`badge ${rate.active ? "badge-success" : "badge-warn"}`}
                    >
                      {rate.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {taxRates.length === 0 && (
            <p className="p-6 text-sm text-[var(--muted)]">No tax rates yet.</p>
          )}
        </div>
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Tax Rates">
        <AuthRequired />
      </AppShell>
    );
  }
}

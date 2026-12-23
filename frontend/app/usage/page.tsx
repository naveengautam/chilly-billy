export const dynamic = "force-dynamic";

import { AppShell } from "../../components/AppShell";
import { AuthRequired } from "../../components/AuthRequired";
import { type Customer, type Subscription } from "../../lib/api";
import { serverGet } from "../../lib/server-api";
import { UsageForm } from "./UsageForm";

type Account = { id: string };
type UsageEvent = {
  id: string;
  eventName: string;
  quantity: number;
  occurredAt: string;
  customerId: string;
};

export default async function UsagePage() {
  try {
    const accounts = await serverGet<Account[]>("/accounts");
    const account = accounts[0];
    const [customers, subscriptions, events] = account
      ? await Promise.all([
          serverGet<Customer[]>(`/customers?accountId=${account.id}`),
          serverGet<Subscription[]>(`/subscriptions?accountId=${account.id}`),
          serverGet<UsageEvent[]>(`/usage/events?accountId=${account.id}`),
        ])
      : [[], [], []];

    return (
      <AppShell
        title="Usage Metering"
        subtitle="Record metered events"
        action={<span className="badge">{events.length} events</span>}
      >
        {account && (
          <UsageForm
            accountId={account.id}
            customers={customers}
            subscriptions={subscriptions}
          />
        )}
        <div className="mt-4 table-wrap">
          <table>
            <thead>
              <tr>
                <th>Event</th>
                <th>Quantity</th>
                <th>Occurred</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td className="font-medium">{event.eventName}</td>
                  <td>{event.quantity}</td>
                  <td className="text-[var(--muted)]">
                    {new Date(event.occurredAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {events.length === 0 && (
            <p className="p-6 text-sm text-[var(--muted)]">No usage events yet.</p>
          )}
        </div>
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Usage Metering">
        <AuthRequired />
      </AppShell>
    );
  }
}

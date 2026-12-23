export const dynamic = "force-dynamic";

import { AppShell } from "../../components/AppShell";
import { AuthRequired } from "../../components/AuthRequired";
import { money, type Customer, type Product, type Subscription } from "../../lib/api";
import { serverGet } from "../../lib/server-api";
import { CancelButton } from "./CancelButton";
import { ChangePlanButton } from "./ChangePlanButton";
import { SubscriptionForm } from "./SubscriptionForm";

type Account = { id: string };

export default async function SubscriptionsPage() {
  try {
    const accounts = await serverGet<Account[]>("/accounts");
    const account = accounts[0];
    const [customers, products, subscriptions] = account
      ? await Promise.all([
          serverGet<Customer[]>(`/customers?accountId=${account.id}`),
          serverGet<Product[]>(`/products?accountId=${account.id}`),
          serverGet<Subscription[]>(`/subscriptions?accountId=${account.id}`),
        ])
      : [[], [], []];

    return (
      <AppShell
        title="Subscriptions"
        subtitle="Create, change, and cancel plans"
        action={<span className="badge">{subscriptions.length} live</span>}
      >
        {account && (
          <SubscriptionForm
            accountId={account.id}
            customers={customers}
            products={products}
          />
        )}
        <div className="mt-4 space-y-3">
          {subscriptions.map((subscription) => (
            <div key={subscription.id} className="panel space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-[var(--navy)]">
                    {subscription.customer?.email} ·{" "}
                    {subscription.price?.product?.name}
                  </p>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    qty {subscription.quantity} ·{" "}
                    {subscription.price
                      ? money(
                          subscription.price.unitAmountCents,
                          subscription.price.currency,
                        )
                      : "—"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`badge ${
                      subscription.status === "ACTIVE"
                        ? "badge-success"
                        : subscription.status === "PAST_DUE"
                          ? "badge-warn"
                          : ""
                    }`}
                  >
                    {subscription.status}
                  </span>
                  {subscription.status !== "CANCELED" && (
                    <CancelButton subscriptionId={subscription.id} />
                  )}
                </div>
              </div>
              {subscription.status !== "CANCELED" && (
                <ChangePlanButton
                  subscriptionId={subscription.id}
                  products={products}
                />
              )}
            </div>
          ))}
          {subscriptions.length === 0 && (
            <div className="panel p-6 text-sm text-[var(--muted)]">
              No subscriptions yet.
            </div>
          )}
        </div>
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Subscriptions">
        <AuthRequired />
      </AppShell>
    );
  }
}

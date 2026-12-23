export const dynamic = "force-dynamic";

import { AppShell } from "../../components/AppShell";
import { AuthRequired } from "../../components/AuthRequired";
import { money, type Customer, type Invoice, type Subscription } from "../../lib/api";
import { serverGet } from "../../lib/server-api";
import { CheckoutButton } from "../invoices/CheckoutButton";

type Account = { id: string };

export default async function PortalPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string; invoiceId?: string }>;
}) {
  const params = await searchParams;

  try {
    const accounts = await serverGet<Account[]>("/accounts");
    const account = accounts[0];
    const [customers, invoices, subscriptions] = account
      ? await Promise.all([
          serverGet<Customer[]>(`/customers?accountId=${account.id}`),
          serverGet<Invoice[]>(`/invoices?accountId=${account.id}`),
          serverGet<Subscription[]>(`/subscriptions?accountId=${account.id}`),
        ])
      : [[], [], []];

    const customer = customers[0];
    const customerInvoices = customer
      ? invoices.filter((invoice) => invoice.customerId === customer.id)
      : invoices;
    const customerSubscriptions = customer
      ? subscriptions.filter((sub) => sub.customerId === customer.id)
      : subscriptions;

    return (
      <AppShell
        title="Customer Portal"
        subtitle="Self-serve subscriptions and invoices"
      >
        {params.checkout && (
          <div className="mb-4 panel p-4 text-sm text-[var(--navy)]">
            Checkout {params.checkout}
            {params.invoiceId ? ` for invoice ${params.invoiceId}` : ""}.
          </div>
        )}

        <div className="panel mb-4 p-5">
          <p className="text-sm text-[var(--muted)]">Signed-in customer (demo)</p>
          <p className="mt-1 text-xl font-semibold text-[var(--navy)]">
            {customer?.name || customer?.email || "No customer yet"}
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="panel p-5">
            <h3 className="text-lg font-semibold text-[var(--navy)]">
              Subscriptions
            </h3>
            <div className="mt-3 space-y-3">
              {customerSubscriptions.map((subscription) => (
                <div
                  key={subscription.id}
                  className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3"
                >
                  <p className="font-medium text-[var(--navy)]">
                    {subscription.price?.product?.name || "Plan"}
                  </p>
                  <p className="text-sm text-[var(--muted)]">
                    {subscription.status}
                  </p>
                </div>
              ))}
              {customerSubscriptions.length === 0 && (
                <p className="text-sm text-[var(--muted)]">No subscriptions.</p>
              )}
            </div>
          </section>

          <section className="panel p-5">
            <h3 className="text-lg font-semibold text-[var(--navy)]">Invoices</h3>
            <div className="mt-3 space-y-3">
              {customerInvoices.map((invoice) => (
                <div
                  key={invoice.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3"
                >
                  <div>
                    <p className="font-medium text-[var(--navy)]">
                      {invoice.number}
                    </p>
                    <p className="text-sm text-[var(--muted)]">
                      {invoice.status} ·{" "}
                      {money(invoice.totalCents, invoice.currency)}
                    </p>
                  </div>
                  {invoice.status === "OPEN" && (
                    <CheckoutButton invoiceId={invoice.id} />
                  )}
                </div>
              ))}
              {customerInvoices.length === 0 && (
                <p className="text-sm text-[var(--muted)]">No invoices.</p>
              )}
            </div>
          </section>
        </div>
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Customer Portal">
        <AuthRequired />
      </AppShell>
    );
  }
}

export const dynamic = "force-dynamic";

import Link from "next/link";
import { AppShell } from "../../../components/AppShell";
import { AuthRequired } from "../../../components/AuthRequired";
import { type Coupon, type Customer, type TaxRate } from "../../../lib/api";
import { serverGet } from "../../../lib/server-api";
import { InvoiceForm } from "../InvoiceForm";

type Account = { id: string };

export default async function CreateInvoicePage() {
  try {
    const accounts = await serverGet<Account[]>("/accounts");
    const account = accounts[0];

    if (!account) {
      return (
        <AppShell title="Create invoice">
          <div className="panel p-6 text-sm text-[var(--muted)]">
            No account found.
          </div>
        </AppShell>
      );
    }

    const [customers, coupons, taxRates] = await Promise.all([
      serverGet<Customer[]>(`/customers?accountId=${account.id}`),
      serverGet<Coupon[]>(`/coupons?accountId=${account.id}`),
      serverGet<TaxRate[]>(`/tax-rates?accountId=${account.id}`),
    ]);

    return (
      <AppShell
        title="Create invoice"
        subtitle="Fill in customer, tax, coupon, and line items"
        action={
          <Link href="/invoices" className="btn btn-secondary">
            Back to invoices
          </Link>
        }
      >
        {customers.length === 0 ? (
          <div className="panel space-y-3 p-6">
            <p className="text-sm text-[var(--muted)]">
              Add a customer before creating an invoice.
            </p>
            <Link href="/customers" className="btn">
              Go to customers
            </Link>
          </div>
        ) : (
          <InvoiceForm
            accountId={account.id}
            customers={customers}
            coupons={coupons}
            taxRates={taxRates}
          />
        )}
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Create invoice">
        <AuthRequired />
      </AppShell>
    );
  }
}

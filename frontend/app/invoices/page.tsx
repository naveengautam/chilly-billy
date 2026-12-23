export const dynamic = "force-dynamic";

import Link from "next/link";
import { AppShell } from "../../components/AppShell";
import { AuthRequired } from "../../components/AuthRequired";
import { type Invoice } from "../../lib/api";
import { serverGet } from "../../lib/server-api";
import { InvoiceList } from "./InvoiceList";

type Account = { id: string };

export default async function InvoicesPage() {
  try {
    const accounts = await serverGet<Account[]>("/accounts");
    const account = accounts[0];
    const invoices = account
      ? await serverGet<Invoice[]>(`/invoices?accountId=${account.id}`)
      : [];

    return (
      <AppShell
        title="Invoices"
        subtitle="Payment history, reminders, and PDF exports"
        action={
          <Link href="/invoices/new" className="btn">
            + New invoice
          </Link>
        }
      >
        {invoices.length === 0 ? (
          <div className="panel space-y-3 p-6">
            <p className="text-sm text-[var(--muted)]">
              No invoices yet. Create a manual invoice or start a subscription.
            </p>
            <Link href="/invoices/new" className="btn">
              Create invoice
            </Link>
          </div>
        ) : (
          <InvoiceList invoices={invoices} />
        )}
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Invoices">
        <AuthRequired />
      </AppShell>
    );
  }
}

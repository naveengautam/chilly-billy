export const dynamic = "force-dynamic";

import Link from "next/link";
import { AppShell } from "../../../components/AppShell";
import { AuthRequired } from "../../../components/AuthRequired";
import { serverGet } from "../../../lib/server-api";
import { CustomerForm } from "../CustomerForm";

type Account = { id: string };

export default async function CreateCustomerPage() {
  try {
    const accounts = await serverGet<Account[]>("/accounts");
    const account = accounts[0];

    if (!account) {
      return (
        <AppShell title="Create customer">
          <div className="panel p-6 text-sm text-[var(--muted)]">
            No account found.
          </div>
        </AppShell>
      );
    }

    return (
      <AppShell
        title="Create customer"
        subtitle="Add billing profile, addresses, and payment defaults"
        action={
          <Link href="/customers" className="btn btn-outline">
            Back to customers
          </Link>
        }
      >
        <CustomerForm accountId={account.id} />
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Create customer">
        <AuthRequired />
      </AppShell>
    );
  }
}

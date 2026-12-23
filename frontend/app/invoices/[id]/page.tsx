export const dynamic = "force-dynamic";

import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AppShell } from "../../../components/AppShell";
import { AuthRequired } from "../../../components/AuthRequired";
import { type Account, type Invoice } from "../../../lib/api";
import { serverGet } from "../../../lib/server-api";
import { AutoPdfExport } from "../AutoPdfExport";
import { DownloadPdfButton } from "../DownloadPdfButton";
import { InvoiceActions } from "../InvoiceActions";
import { InvoiceDocument } from "../InvoiceDocument";

export default async function InvoiceViewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  try {
    const [invoice, accounts] = await Promise.all([
      serverGet<Invoice>(`/invoices/${id}`),
      serverGet<Account[]>("/accounts"),
    ]);

    if (!invoice) {
      notFound();
    }

    const account =
      accounts.find((row) => row.id === invoice.accountId) ?? accounts[0];

    if (!account) {
      return (
        <AppShell title="Invoice">
          <div className="panel p-6 text-sm text-[var(--muted)]">
            Account not found for this invoice.
          </div>
        </AppShell>
      );
    }

    return (
      <AppShell
        title={invoice.number}
        subtitle="Invoice preview and PDF export"
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/invoices" className="btn btn-secondary">
              Back to list
            </Link>
            <DownloadPdfButton invoiceNumber={invoice.number} />
          </div>
        }
      >
        <Suspense fallback={null}>
          <AutoPdfExport invoiceId={invoice.id} invoiceNumber={invoice.number} />
        </Suspense>

        <div className="mb-5 panel p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--muted)]">
              Manage status and payments, then download the styled PDF.
            </p>
            <InvoiceActions
              invoiceId={invoice.id}
              status={invoice.status}
              showView={false}
            />
          </div>
        </div>

        <div className="invoice-print-area mx-auto max-w-4xl">
          <InvoiceDocument invoice={invoice} account={account} />
        </div>
      </AppShell>
    );
  } catch (error) {
    if (error instanceof Error && error.message.includes("not found")) {
      notFound();
    }

    return (
      <AppShell title="Invoice">
        <AuthRequired />
      </AppShell>
    );
  }
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../lib/api";
import { CheckoutButton } from "./CheckoutButton";

export function InvoiceActions({
  invoiceId,
  status,
  showView = true,
}: {
  invoiceId: string;
  status: string;
  showView?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>, success: string) {
    setLoading(true);
    setMessage(null);
    try {
      await action();
      setMessage(success);
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Action failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {showView && (
          <Link href={`/invoices/${invoiceId}`} className="btn btn-secondary">
            View
          </Link>
        )}

        {status === "DRAFT" && (
          <>
            <button
              className="btn"
              disabled={loading}
              onClick={() =>
                run(() => api.issueInvoice(invoiceId), "Invoice issued")
              }
            >
              Issue
            </button>
            <button
              className="btn btn-secondary"
              disabled={loading}
              onClick={() =>
                run(() => api.voidInvoice(invoiceId), "Invoice voided")
              }
            >
              Void
            </button>
          </>
        )}

        {status === "OPEN" && (
          <>
            <CheckoutButton invoiceId={invoiceId} />
            <button
              className="btn btn-navy"
              disabled={loading}
              onClick={() =>
                run(
                  () =>
                    api.markInvoicePaid(invoiceId, {
                      provider: "manual",
                      note: "Marked paid offline",
                    }),
                  "Marked paid offline",
                )
              }
            >
              Mark paid
            </button>
            <button
              className="btn btn-secondary"
              disabled={loading}
              onClick={() =>
                run(
                  () => api.sendInvoiceReminder(invoiceId),
                  "Reminder sent",
                )
              }
            >
              Remind
            </button>
            <button
              className="btn btn-secondary"
              disabled={loading}
              onClick={() =>
                run(() => api.voidInvoice(invoiceId), "Invoice voided")
              }
            >
              Void
            </button>
          </>
        )}

        {status === "UNCOLLECTIBLE" && (
          <button
            className="btn btn-navy"
            disabled={loading}
            onClick={() =>
              run(
                () =>
                  api.markInvoicePaid(invoiceId, {
                    provider: "manual",
                    note: "Recovered offline",
                  }),
                "Recovered and marked paid",
              )
            }
          >
            Mark paid
          </button>
        )}
      </div>
      {message && <p className="text-xs text-[var(--muted)]">{message}</p>}
    </div>
  );
}

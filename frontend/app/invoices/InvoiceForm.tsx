"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  api,
  money,
  type Coupon,
  type Customer,
  type TaxRate,
} from "../../lib/api";

type LineDraft = {
  description: string;
  quantity: string;
  unitAmount: string;
};

export function InvoiceForm({
  accountId,
  customers,
  coupons,
  taxRates,
}: {
  accountId: string;
  customers: Customer[];
  coupons: Coupon[];
  taxRates: TaxRate[];
}) {
  const router = useRouter();
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? "");
  const [currency, setCurrency] = useState("usd");
  const [couponCode, setCouponCode] = useState("");
  const [taxRateId, setTaxRateId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [issueNow, setIssueNow] = useState(true);
  const [lines, setLines] = useState<LineDraft[]>([
    {
      description: "Professional services",
      quantity: "1",
      unitAmount: "250.00",
    },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const previewSubtotal = useMemo(
    () =>
      lines.reduce((sum, line) => {
        const qty = Math.max(Number(line.quantity) || 0, 0);
        const unit = Math.round((Number(line.unitAmount) || 0) * 100);
        return sum + qty * unit;
      }, 0),
    [lines],
  );

  function updateLine(index: number, patch: Partial<LineDraft>) {
    setLines((current) =>
      current.map((line, i) => (i === index ? { ...line, ...patch } : line)),
    );
  }

  function addLine() {
    setLines((current) => [
      ...current,
      { description: "", quantity: "1", unitAmount: "0.00" },
    ]);
  }

  function removeLine(index: number) {
    setLines((current) =>
      current.length <= 1 ? current : current.filter((_, i) => i !== index),
    );
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (!customerId) {
        throw new Error("Select a customer");
      }

      const lineItems = lines
        .map((line) => ({
          description: line.description.trim(),
          quantity: Math.max(Math.floor(Number(line.quantity) || 0), 1),
          unitAmountCents: Math.round((Number(line.unitAmount) || 0) * 100),
        }))
        .filter((line) => line.description.length > 0);

      if (!lineItems.length) {
        throw new Error("Add at least one line item");
      }

      await api.createInvoice({
        accountId,
        customerId,
        currency,
        couponCode: couponCode || undefined,
        taxRateId: taxRateId || undefined,
        applyDefaultTax: !taxRateId,
        dueDate: dueDate || undefined,
        notes: notes || undefined,
        issueNow,
        lineItems,
      });

      router.push("/invoices");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create invoice");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="panel space-y-4 p-5">
        <div>
          <h3 className="text-lg font-semibold text-[var(--navy)]">
            Invoice details
          </h3>
          <p className="text-sm text-[var(--muted)]">
            Choose the customer and billing options for this invoice.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-[var(--navy)]">Customer</span>
            <select
              className="input"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              required
            >
              <option value="" disabled>
                Select customer
              </option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name
                    ? `${customer.name} (${customer.email})`
                    : customer.email}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-[var(--navy)]">Currency</span>
            <select
              className="input"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              <option value="usd">USD</option>
              <option value="eur">EUR</option>
              <option value="gbp">GBP</option>
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-[var(--navy)]">Coupon</span>
            <select
              className="input"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
            >
              <option value="">No coupon</option>
              {coupons
                .filter((coupon) => coupon.active)
                .map((coupon) => (
                  <option key={coupon.id} value={coupon.code}>
                    {coupon.code}
                    {coupon.percentOff ? ` (${coupon.percentOff}% off)` : ""}
                    {coupon.amountOffCents
                      ? ` (${money(coupon.amountOffCents)} off)`
                      : ""}
                  </option>
                ))}
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-[var(--navy)]">Tax rate</span>
            <select
              className="input"
              value={taxRateId}
              onChange={(e) => setTaxRateId(e.target.value)}
            >
              <option value="">Use account default tax</option>
              {taxRates
                .filter((rate) => rate.active)
                .map((rate) => (
                  <option key={rate.id} value={rate.id}>
                    {rate.name} ({rate.percentage}
                    %{rate.inclusive ? ", inclusive" : ""})
                  </option>
                ))}
            </select>
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-[var(--navy)]">Due date</span>
            <input
              className="input"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-[var(--navy)]">Notes</span>
            <input
              className="input"
              placeholder="Optional note for the customer email"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
        </div>

        <label className="flex items-center gap-2 text-sm text-[var(--navy)]">
          <input
            type="checkbox"
            checked={issueNow}
            onChange={(e) => setIssueNow(e.target.checked)}
          />
          Issue invoice immediately (otherwise save as draft)
        </label>
      </div>

      <div className="panel space-y-4 p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-[var(--navy)]">
              Line items
            </h3>
            <p className="text-sm text-[var(--muted)]">
              Add the products or services to bill.
            </p>
          </div>
          <p className="text-sm font-medium text-[var(--navy)]">
            Subtotal preview {money(previewSubtotal, currency)}
          </p>
        </div>

        <div className="space-y-3">
          {lines.map((line, index) => (
            <div
              key={index}
              className="grid gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3 md:grid-cols-[1.6fr_0.6fr_0.8fr_auto]"
            >
              <label className="space-y-1.5 text-sm">
                <span className="font-medium text-[var(--navy)]">
                  Description
                </span>
                <input
                  className="input"
                  placeholder="Description"
                  value={line.description}
                  onChange={(e) =>
                    updateLine(index, { description: e.target.value })
                  }
                  required
                />
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="font-medium text-[var(--navy)]">Qty</span>
                <input
                  className="input"
                  type="number"
                  min={1}
                  step={1}
                  value={line.quantity}
                  onChange={(e) =>
                    updateLine(index, { quantity: e.target.value })
                  }
                  required
                />
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="font-medium text-[var(--navy)]">
                  Unit amount
                </span>
                <input
                  className="input"
                  type="number"
                  min={0}
                  step="0.01"
                  value={line.unitAmount}
                  onChange={(e) =>
                    updateLine(index, { unitAmount: e.target.value })
                  }
                  required
                />
              </label>
              <div className="flex items-end">
                <button
                  type="button"
                  className="btn btn-secondary w-full"
                  onClick={() => removeLine(index)}
                  disabled={lines.length <= 1}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>

        <button type="button" className="btn btn-secondary" onClick={addLine}>
          Add line item
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/invoices" className="btn btn-secondary">
          Cancel
        </Link>
        <button className="btn" disabled={loading || !customerId}>
          {loading
            ? "Creating..."
            : issueNow
              ? "Create & issue invoice"
              : "Save draft invoice"}
        </button>
      </div>
    </form>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../lib/api";

const empty = {
  name: "",
  email: "",
  companyName: "",
  phone: "",
  taxId: "",
  currency: "usd",
  paymentTerms: "NET_30",
  paymentMethod: "",
  externalRef: "",
  notes: "",
  tags: "",
  billingStreet: "",
  billingCity: "",
  billingState: "",
  billingPostalCode: "",
  billingCountry: "",
  shippingStreet: "",
  shippingCity: "",
  shippingState: "",
  shippingPostalCode: "",
  shippingCountry: "",
  copyShipping: false,
};

export function CustomerForm({ accountId }: { accountId: string }) {
  const router = useRouter();
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function setField(key: keyof typeof empty, value: string | boolean) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const shipping = form.copyShipping
        ? {
            shippingStreet: form.billingStreet || undefined,
            shippingCity: form.billingCity || undefined,
            shippingState: form.billingState || undefined,
            shippingPostalCode: form.billingPostalCode || undefined,
            shippingCountry: form.billingCountry || undefined,
          }
        : {
            shippingStreet: form.shippingStreet || undefined,
            shippingCity: form.shippingCity || undefined,
            shippingState: form.shippingState || undefined,
            shippingPostalCode: form.shippingPostalCode || undefined,
            shippingCountry: form.shippingCountry || undefined,
          };

      await api.createCustomer({
        accountId,
        name: form.name.trim(),
        email: form.email.trim(),
        companyName: form.companyName || undefined,
        phone: form.phone || undefined,
        taxId: form.taxId || undefined,
        currency: form.currency,
        paymentTerms: form.paymentTerms,
        paymentMethod: form.paymentMethod || undefined,
        externalRef: form.externalRef || undefined,
        notes: form.notes || undefined,
        tags: form.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        billingStreet: form.billingStreet || undefined,
        billingCity: form.billingCity || undefined,
        billingState: form.billingState || undefined,
        billingPostalCode: form.billingPostalCode || undefined,
        billingCountry: form.billingCountry || undefined,
        ...shipping,
      });

      router.push("/customers");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create customer");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <section className="panel space-y-4 p-5">
        <div>
          <h3 className="text-lg font-semibold text-[var(--navy)]">
            Required details
          </h3>
          <p className="text-sm text-[var(--muted)]">
            Customer name and email are used for invoices and reminders.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Customer name" required>
            <input
              className="input"
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
              required
            />
          </Field>
          <Field label="Email address" required>
            <input
              className="input"
              type="email"
              value={form.email}
              onChange={(e) => setField("email", e.target.value)}
              required
            />
          </Field>
        </div>
      </section>

      <section className="panel space-y-4 p-5">
        <div>
          <h3 className="text-lg font-semibold text-[var(--navy)]">
            Billing defaults
          </h3>
          <p className="text-sm text-[var(--muted)]">
            Currency and payment terms apply to future invoices.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Currency">
            <select
              className="input"
              value={form.currency}
              onChange={(e) => setField("currency", e.target.value)}
            >
              <option value="usd">USD</option>
              <option value="eur">EUR</option>
              <option value="gbp">GBP</option>
              <option value="cad">CAD</option>
              <option value="aud">AUD</option>
            </select>
          </Field>
          <Field label="Payment terms">
            <select
              className="input"
              value={form.paymentTerms}
              onChange={(e) => setField("paymentTerms", e.target.value)}
            >
              <option value="DUE_ON_RECEIPT">Due on receipt</option>
              <option value="NET_7">Net 7</option>
              <option value="NET_15">Net 15</option>
              <option value="NET_30">Net 30</option>
              <option value="NET_45">Net 45</option>
              <option value="NET_60">Net 60</option>
            </select>
          </Field>
          <Field label="Preferred payment method">
            <select
              className="input"
              value={form.paymentMethod}
              onChange={(e) => setField("paymentMethod", e.target.value)}
            >
              <option value="">Not set</option>
              <option value="CARD">Card</option>
              <option value="BANK_ACCOUNT">Bank account</option>
              <option value="DIRECT_DEBIT">Direct debit</option>
            </select>
          </Field>
        </div>
      </section>

      <section className="panel space-y-4 p-5">
        <div>
          <h3 className="text-lg font-semibold text-[var(--navy)]">
            Billing address
          </h3>
          <p className="text-sm text-[var(--muted)]">
            Used for tax calculation and compliance.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Street" className="md:col-span-2">
            <input
              className="input"
              value={form.billingStreet}
              onChange={(e) => setField("billingStreet", e.target.value)}
            />
          </Field>
          <Field label="City">
            <input
              className="input"
              value={form.billingCity}
              onChange={(e) => setField("billingCity", e.target.value)}
            />
          </Field>
          <Field label="State / region">
            <input
              className="input"
              value={form.billingState}
              onChange={(e) => setField("billingState", e.target.value)}
            />
          </Field>
          <Field label="Postal code">
            <input
              className="input"
              value={form.billingPostalCode}
              onChange={(e) => setField("billingPostalCode", e.target.value)}
            />
          </Field>
          <Field label="Country">
            <input
              className="input"
              value={form.billingCountry}
              onChange={(e) => setField("billingCountry", e.target.value)}
            />
          </Field>
        </div>
      </section>

      <section className="panel space-y-4 p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-[var(--navy)]">
              Shipping address
            </h3>
            <p className="text-sm text-[var(--muted)]">Optional delivery address.</p>
          </div>
          <label className="flex items-center gap-2 text-sm text-[var(--navy)]">
            <input
              type="checkbox"
              checked={form.copyShipping}
              onChange={(e) => setField("copyShipping", e.target.checked)}
            />
            Same as billing
          </label>
        </div>
        {!form.copyShipping && (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Street" className="md:col-span-2">
              <input
                className="input"
                value={form.shippingStreet}
                onChange={(e) => setField("shippingStreet", e.target.value)}
              />
            </Field>
            <Field label="City">
              <input
                className="input"
                value={form.shippingCity}
                onChange={(e) => setField("shippingCity", e.target.value)}
              />
            </Field>
            <Field label="State / region">
              <input
                className="input"
                value={form.shippingState}
                onChange={(e) => setField("shippingState", e.target.value)}
              />
            </Field>
            <Field label="Postal code">
              <input
                className="input"
                value={form.shippingPostalCode}
                onChange={(e) => setField("shippingPostalCode", e.target.value)}
              />
            </Field>
            <Field label="Country">
              <input
                className="input"
                value={form.shippingCountry}
                onChange={(e) => setField("shippingCountry", e.target.value)}
              />
            </Field>
          </div>
        )}
      </section>

      <section className="panel space-y-4 p-5">
        <div>
          <h3 className="text-lg font-semibold text-[var(--navy)]">
            Optional profile
          </h3>
          <p className="text-sm text-[var(--muted)]">
            Extra details for CRM and accounting.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Company name">
            <input
              className="input"
              value={form.companyName}
              onChange={(e) => setField("companyName", e.target.value)}
            />
          </Field>
          <Field label="Phone number">
            <input
              className="input"
              value={form.phone}
              onChange={(e) => setField("phone", e.target.value)}
            />
          </Field>
          <Field label="Tax ID / VAT / GST">
            <input
              className="input"
              value={form.taxId}
              onChange={(e) => setField("taxId", e.target.value)}
            />
          </Field>
          <Field label="External reference / customer ID">
            <input
              className="input"
              placeholder="Auto-generated if empty"
              value={form.externalRef}
              onChange={(e) => setField("externalRef", e.target.value)}
            />
          </Field>
          <Field label="Tags" className="md:col-span-2">
            <input
              className="input"
              placeholder="Comma-separated, e.g. enterprise, vip"
              value={form.tags}
              onChange={(e) => setField("tags", e.target.value)}
            />
          </Field>
          <Field label="Notes" className="md:col-span-2">
            <textarea
              className="input min-h-28"
              value={form.notes}
              onChange={(e) => setField("notes", e.target.value)}
            />
          </Field>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/customers" className="btn btn-secondary">
          Cancel
        </Link>
        <button className="btn" disabled={loading}>
          {loading ? "Saving..." : "Create customer"}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  required,
  className = "",
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`space-y-1.5 text-sm ${className}`}>
      <span className="font-medium text-[var(--navy)]">
        {label}
        {required ? " *" : ""}
      </span>
      {children}
    </label>
  );
}

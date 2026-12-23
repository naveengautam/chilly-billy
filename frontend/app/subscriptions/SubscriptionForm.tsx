"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, type Customer, type Product } from "../../lib/api";

export function SubscriptionForm({
  accountId,
  customers,
  products,
}: {
  accountId: string;
  customers: Customer[];
  products: Product[];
}) {
  const router = useRouter();
  const prices = products.flatMap((product) =>
    product.prices.map((price) => ({
      ...price,
      label: `${product.name} — ${price.nickname || price.billingInterval}`,
    })),
  );

  const [customerId, setCustomerId] = useState(customers[0]?.id ?? "");
  const [priceId, setPriceId] = useState(prices[0]?.id ?? "");
  const [couponCode, setCouponCode] = useState("WELCOME10");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await api.createSubscription({
        accountId,
        customerId,
        priceId,
        couponCode: couponCode || undefined,
      });
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create subscription",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel grid gap-3 p-5 md:grid-cols-4">
      <select
        className="input"
        value={customerId}
        onChange={(e) => setCustomerId(e.target.value)}
        required
      >
        {customers.map((customer) => (
          <option key={customer.id} value={customer.id}>
            {customer.email}
          </option>
        ))}
      </select>
      <select
        className="input"
        value={priceId}
        onChange={(e) => setPriceId(e.target.value)}
        required
      >
        {prices.map((price) => (
          <option key={price.id} value={price.id}>
            {price.label}
          </option>
        ))}
      </select>
      <input
        className="input"
        placeholder="Coupon code"
        value={couponCode}
        onChange={(e) => setCouponCode(e.target.value)}
      />
      <button className="btn" disabled={loading || !customerId || !priceId}>
        {loading ? "Creating..." : "Create subscription"}
      </button>
      {error && <p className="md:col-span-4 text-sm text-red-600">{error}</p>}
    </form>
  );
}

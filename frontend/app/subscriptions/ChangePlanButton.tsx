"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, type Product } from "../../lib/api";

export function ChangePlanButton({
  subscriptionId,
  products,
}: {
  subscriptionId: string;
  products: Product[];
}) {
  const router = useRouter();
  const prices = products.flatMap((product) =>
    product.prices.map((price) => ({
      id: price.id,
      label: `${product.name} — ${price.nickname || price.billingInterval}`,
    })),
  );
  const [priceId, setPriceId] = useState(prices[0]?.id ?? "");
  const [loading, setLoading] = useState(false);

  async function onChange() {
    setLoading(true);
    try {
      await api.changePlan(subscriptionId, { priceId });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex gap-2">
      <select
        className="input"
        value={priceId}
        onChange={(e) => setPriceId(e.target.value)}
      >
        {prices.map((price) => (
          <option key={price.id} value={price.id}>
            {price.label}
          </option>
        ))}
      </select>
      <button className="btn btn-secondary" onClick={onChange} disabled={loading}>
        {loading ? "Updating..." : "Change plan"}
      </button>
    </div>
  );
}

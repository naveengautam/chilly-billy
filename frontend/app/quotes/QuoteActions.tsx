"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../lib/api";

export function QuoteActions({
  quoteId,
  products,
}: {
  quoteId: string;
  products: Array<{
    name: string;
    prices: Array<{ id: string; nickname?: string | null }>;
  }>;
}) {
  const router = useRouter();
  const prices = products.flatMap((product) =>
    product.prices.map((price) => ({
      id: price.id,
      label: `${product.name} — ${price.nickname || "price"}`,
    })),
  );
  const [priceId, setPriceId] = useState(prices[0]?.id ?? "");
  const [loading, setLoading] = useState(false);

  async function send() {
    setLoading(true);
    try {
      await api.sendQuote(quoteId);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function accept() {
    setLoading(true);
    try {
      await api.acceptQuote(quoteId, priceId || undefined);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button className="btn btn-secondary" onClick={send} disabled={loading}>
        Send
      </button>
      <select
        className="input max-w-xs"
        value={priceId}
        onChange={(e) => setPriceId(e.target.value)}
      >
        {prices.map((price) => (
          <option key={price.id} value={price.id}>
            {price.label}
          </option>
        ))}
      </select>
      <button className="btn" onClick={accept} disabled={loading}>
        Accept + convert
      </button>
    </div>
  );
}

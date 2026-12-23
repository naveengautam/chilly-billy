"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../lib/api";

export function TaxForm({ accountId }: { accountId: string }) {
  const router = useRouter();
  const [name, setName] = useState("VAT");
  const [percentage, setPercentage] = useState("20");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      await api.createTaxRate({
        accountId,
        name,
        percentage: Number(percentage),
        setAsDefault: true,
      });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel grid gap-3 p-5 md:grid-cols-3">
      <input
        className="input"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />
      <input
        className="input"
        type="number"
        step="0.01"
        min={0}
        value={percentage}
        onChange={(e) => setPercentage(e.target.value)}
        required
      />
      <button className="btn" disabled={loading}>
        {loading ? "Saving..." : "Save as default tax"}
      </button>
    </form>
  );
}

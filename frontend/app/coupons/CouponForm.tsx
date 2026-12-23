"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../lib/api";

export function CouponForm({ accountId }: { accountId: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [percentOff, setPercentOff] = useState("10");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.createCoupon({
        accountId,
        code,
        type: "PERCENT",
        percentOff: Number(percentOff),
      });
      setCode("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel grid gap-3 p-5 md:grid-cols-3">
      <input
        className="input"
        placeholder="Code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        required
      />
      <input
        className="input"
        type="number"
        min={1}
        max={100}
        value={percentOff}
        onChange={(e) => setPercentOff(e.target.value)}
        required
      />
      <button className="btn" disabled={loading}>
        {loading ? "Saving..." : "Create percent coupon"}
      </button>
      {error && <p className="md:col-span-3 text-sm text-red-600">{error}</p>}
    </form>
  );
}

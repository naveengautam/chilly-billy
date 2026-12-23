"use client";

import { useState } from "react";
import { api } from "../../lib/api";

export function CheckoutButton({ invoiceId }: { invoiceId: string }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onCheckout() {
    setLoading(true);
    setMessage(null);
    try {
      const result = await api.createCheckout(invoiceId);
      setMessage(result.message ?? `Checkout mode: ${result.mode}`);
      if (result.checkoutUrl) {
        window.location.href = result.checkoutUrl;
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button className="btn" onClick={onCheckout} disabled={loading}>
        {loading ? "Starting..." : "Collect payment"}
      </button>
      {message && <p className="text-xs text-[var(--muted)]">{message}</p>}
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../lib/api";

export function CancelButton({ subscriptionId }: { subscriptionId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onCancel() {
    setLoading(true);
    try {
      await api.cancelSubscription(subscriptionId, true);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button className="btn btn-secondary" onClick={onCancel} disabled={loading}>
      {loading ? "Canceling..." : "Cancel"}
    </button>
  );
}

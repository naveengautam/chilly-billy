"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../lib/api";

export function ProcessDunningButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    setLoading(true);
    setError(null);
    try {
      await api.processDunning();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process dunning");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button className="btn btn-outline" disabled={loading} onClick={onClick}>
        {loading ? "Processing…" : "Process retries"}
      </button>
      {error ? <p className="max-w-xs text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

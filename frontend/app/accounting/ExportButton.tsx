"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../lib/api";

export function ExportButton({ invoiceId }: { invoiceId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onExport() {
    setLoading(true);
    try {
      await api.exportInvoiceAccounting(invoiceId, "QUICKBOOKS");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button className="btn btn-secondary" onClick={onExport} disabled={loading}>
      {loading ? "Exporting..." : "Export to QuickBooks format"}
    </button>
  );
}

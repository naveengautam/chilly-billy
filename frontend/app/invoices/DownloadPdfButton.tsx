"use client";

import { useState } from "react";

export function DownloadPdfButton({
  invoiceNumber,
}: {
  invoiceNumber: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDownload() {
    setLoading(true);
    setError(null);

    try {
      const root = document.getElementById("invoice-pdf-root");
      if (!root) {
        throw new Error("Invoice template not found");
      }

      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import("html2canvas-pro"),
        import("jspdf"),
      ]);

      const canvas = await html2canvas(root, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
      });

      const image = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "pt",
        format: "a4",
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 24;
      const usableWidth = pageWidth - margin * 2;
      const usableHeight = pageHeight - margin * 2;
      const ratio = usableWidth / canvas.width;
      const renderedHeight = canvas.height * ratio;

      let heightLeft = renderedHeight;
      let position = margin;

      pdf.addImage(image, "PNG", margin, position, usableWidth, renderedHeight);
      heightLeft -= usableHeight;

      while (heightLeft > 0) {
        position = margin - (renderedHeight - heightLeft);
        pdf.addPage();
        pdf.addImage(
          image,
          "PNG",
          margin,
          position,
          usableWidth,
          renderedHeight,
        );
        heightLeft -= usableHeight;
      }

      pdf.save(`${invoiceNumber}.pdf`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF export failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        className="btn"
        onClick={onDownload}
        disabled={loading}
      >
        {loading ? "Preparing PDF..." : "Download PDF"}
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export function AutoPdfExport({
  invoiceId,
  invoiceNumber,
}: {
  invoiceId: string;
  invoiceNumber: string;
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const shouldExport = searchParams.get("export") === "pdf";

  useEffect(() => {
    if (!shouldExport) return;

    let cancelled = false;

    async function run() {
      const root = document.getElementById("invoice-pdf-root");
      if (!root) return;

      try {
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

        if (cancelled) return;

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
        const renderedHeight = canvas.height * (usableWidth / canvas.width);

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
      } finally {
        if (!cancelled) {
          router.replace(`/invoices/${invoiceId}`);
        }
      }
    }

    const timer = window.setTimeout(run, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [shouldExport, invoiceId, invoiceNumber, router]);

  if (!shouldExport) return null;

  return (
    <div className="mb-4 rounded-2xl border border-[var(--line)] bg-[var(--accent-soft)] px-4 py-3 text-sm text-[var(--navy)]">
      Preparing PDF download…
    </div>
  );
}

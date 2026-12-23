"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../lib/api";

export function RecognizeButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onClick() {
    setLoading(true);
    try {
      await api.recognizeRevenueDue();
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button className="btn" onClick={onClick} disabled={loading}>
      {loading ? "Recognizing..." : "Recognize due revenue"}
    </button>
  );
}

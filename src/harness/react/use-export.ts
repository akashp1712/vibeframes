import { useState, useCallback } from "react";
import type { Proof } from "@/quality/policy";

export type ReviewTake = { id: string; proof: Proof };
export function useExport(projectId: string) {
  const [exporting, setExporting] = useState(false);
  const run = useCallback(
    async (paletteId: string): Promise<ReviewTake> => {
      setExporting(true);
      try {
        const res = await fetch("/api/render", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ projectId, paletteId }),
        });
        if (!res.ok) throw new Error((await res.json()).error || "Render failed");
        return res.json();
      } finally {
        setExporting(false);
      }
    },
    [projectId],
  );
  return { run, exporting };
}

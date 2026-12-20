import { useEffect, useState } from "react";

/**
 * The quiet space a page shows while its file downloads. If that takes more than a
 * few seconds (a weak phone connection), it says so and offers Reload, instead of
 * leaving the member looking at nothing (2026-12-20).
 */
export default function PageLoading({ minHeight = "60vh" }: { minHeight?: string }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => { const t = window.setTimeout(() => setSlow(true), 6000); return () => window.clearTimeout(t); }, []);
  return (
    <div aria-busy="true" style={{ minHeight, display: "grid", placeItems: "center", padding: 24 }}>
      {slow && (
        <div role="status" style={{ textAlign: "center", maxWidth: 340, fontSize: 15, lineHeight: 1.5, opacity: 0.85 }}>
          <p style={{ margin: 0 }}>This page is taking longer than usual to open. Your connection may be slow.</p>
          <button type="button" onClick={() => window.location.reload()}
            style={{ marginTop: 14, padding: "10px 20px", borderRadius: 999, border: "1px solid currentColor", background: "transparent", color: "inherit", font: "inherit", fontWeight: 600, cursor: "pointer" }}>
            Reload
          </button>
        </div>
      )}
    </div>
  );
}

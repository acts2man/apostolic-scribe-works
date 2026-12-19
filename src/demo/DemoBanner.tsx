import { useEffect } from "react";
import { toast } from "sonner";
import { onDemoToolBlocked } from "./backend";
import { DEMO_TOOL_MESSAGE } from "./config";

/** The demo's one line of its own: what this is, and where the real thing lives. */
export default function DemoBanner() {
  useEffect(() => onDemoToolBlocked(() => {
    toast(DEMO_TOOL_MESSAGE, { id: "demo-tool", duration: 7000 });
  }), []);

  return (
    <>
    <style>{`.mos-demo-pill{bottom:14px}@media (max-width:767px){.mos-demo-pill{bottom:calc(76px + env(safe-area-inset-bottom))}}`}</style>
    <div
      role="note"
      className="mos-demo-pill"
      style={{
        position: "fixed", left: "50%", transform: "translateX(-50%)", zIndex: 60,
        display: "flex", alignItems: "center", gap: 10, padding: "6px 8px 6px 14px",
        background: "rgba(20, 28, 40, 0.92)", color: "#f3ead8", borderRadius: 999,
        border: "1px solid rgba(201, 149, 43, 0.55)", boxShadow: "0 6px 20px rgba(0,0,0,0.25)",
        font: "500 12.5px/1.2 Manrope, Inter, system-ui, sans-serif", whiteSpace: "nowrap", maxWidth: "calc(100vw - 16px)",
      }}
    >
      <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>Demo · nothing you change is saved</span>
      <a
        href="https://getministryos.com"
        target="_blank"
        rel="noopener noreferrer"
        style={{ background: "#c9952b", color: "#1a2332", borderRadius: 999, padding: "5px 11px", fontWeight: 700, textDecoration: "none" }}
      >
        Get MinistryOS
      </a>
    </div>
    </>
  );
}

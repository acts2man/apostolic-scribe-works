import { Link } from "react-router-dom";
import { Zap } from "lucide-react";
import { useCreditStatus } from "@/hooks/useCreditStatus";
import "@/styles/app/credits.css";

/** The balance, small but always in view. Tapping it opens the usage page. Not shown on Free or to the owner. */
export function CreditPill({ variant }: { variant: "rail" | "bar" }) {
  const s = useCreditStatus();
  if (!s.visible) return null;
  const pct = Math.min(100, Math.round((s.total / s.base) * 100));
  const word = s.level === "empty" ? "out of credits" : s.level === "low" ? "credits left, running low" : "credits left";
  return (
    <Link to="/account" className={`mos-credit mos-credit-${variant === "bar" ? "top" : "rail"}`} data-level={s.level} aria-label={`${s.total} ${word}. See your usage`} title="Your credits and usage">
      <Zap aria-hidden />
      <span className="mos-credit-n"><b>{s.total}</b><small>{s.level === "empty" ? "out" : "credits"}</small></span>
      <i className="mos-credit-meter" aria-hidden><u style={{ width: `${Math.max(s.total > 0 ? 6 : 0, pct)}%` }} /></i>
    </Link>
  );
}

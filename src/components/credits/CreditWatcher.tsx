import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { X, Zap } from "lucide-react";
import { CREDITS_CHANGED, CREDITS_OUT } from "@/lib/creditEvents";
import { useAuth } from "@/contexts/AuthContext";
import { useCreditStatus } from "@/hooks/useCreditStatus";
import { supabase } from "@/integrations/supabase/client";
import { TopUpDialog, BEFORE_KEY } from "./TopUpDialog";
import "@/styles/app/credits.css";

const DISMISS = "mos-credit-dismissed";

/**
 * Keeps the balance fresh, warns when it runs low, opens the top-up when a call is refused for
 * lack of credits, and, when the member comes back from paying, waits for the credits to land.
 */
export default function CreditWatcher() {
  const qc = useQueryClient();
  const s = useCreditStatus();
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState<string | null>(() => { try { return sessionStorage.getItem(DISMISS); } catch { return null; } });
  const location = useLocation(); const navigate = useNavigate();
  const polling = useRef(false);

  useEffect(() => {
    const refresh = () => qc.invalidateQueries({ queryKey: ["my-credits"] });
    const out = () => { refresh(); setOpen(true); };
    window.addEventListener(CREDITS_CHANGED, refresh);
    window.addEventListener(CREDITS_OUT, out);
    window.addEventListener("focus", refresh);
    return () => { window.removeEventListener(CREDITS_CHANGED, refresh); window.removeEventListener(CREDITS_OUT, out); window.removeEventListener("focus", refresh); };
  }, [qc]);

  // Back from Stripe after buying a pack: wait (up to about 40 seconds) for the credits to arrive.
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    // A plan checkout returns to the Plan and billing tab, which waits for the plan itself.
    if (location.pathname !== "/account" || p.get("tab") === "plan" || p.get("checkout") !== "success" || polling.current) return;
    polling.current = true;
    p.delete("checkout");
    navigate({ pathname: location.pathname, search: p.toString() ? `?${p}` : "" }, { replace: true });
    let before = 0;
    try { before = Number(sessionStorage.getItem(BEFORE_KEY) ?? 0); sessionStorage.removeItem(BEFORE_KEY); } catch { /* ignore */ }
    toast.message("Payment received. Adding your credits…");
    let tries = 0;
    const timer = window.setInterval(async () => {
      tries += 1;
      const { data } = await (supabase.rpc as any)("my_credits");
      const total = Number((data as any)?.total ?? 0);
      qc.invalidateQueries({ queryKey: ["my-credits"] });
      if (total > before) {
        window.clearInterval(timer); polling.current = false;
        toast.success(`${total - before} credits added. You can carry on.`);
        try { sessionStorage.removeItem(DISMISS); setDismissed(null); } catch { /* ignore */ }
      } else if (tries >= 20) {
        window.clearInterval(timer); polling.current = false;
        toast.message("Your payment is still being confirmed. Your credits will appear here shortly.");
      }
    }, 2000);
  }, [location.pathname, location.search, navigate, qc]);

  const level = s.visible ? s.level : "ok";
  const { isViewingAs } = useAuth();
  // An admin viewing a member sees the balance, but is not nagged to top it up on their behalf.
  const show = level !== "ok" && dismissed !== level && !isViewingAs;
  if (!s.visible) return <TopUpDialog open={open} onOpenChange={setOpen} />;
  return (
    <>
      {show && (
        <div className="mos-credit-prompt" data-level={level} role="status">
          <Zap aria-hidden />
          <p>
            <b>{level === "empty" ? "You're out of credits." : `Only ${s.total} credits left.`}</b>{" "}
            {level === "empty" ? "Add credits to keep going." : "Top up so you don't get stopped mid-way."}
          </p>
          <button type="button" className="mos-credit-go" onClick={() => setOpen(true)}>Top up</button>
          <button type="button" className="mos-credit-x" aria-label="Dismiss" onClick={() => { try { sessionStorage.setItem(DISMISS, level); } catch { /* ignore */ } setDismissed(level); }}><X /></button>
        </div>
      )}
      <TopUpDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

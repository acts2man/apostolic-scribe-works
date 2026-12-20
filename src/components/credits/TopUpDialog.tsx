import { useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Zap } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import { messageFromFunctionError } from "@/lib/edgeFunctionError";
import { PACKS, fmtCredits, money, normalizePlan } from "@/data/plans";
import { useCreditStatus } from "@/hooks/useCreditStatus";

const date = (s: string | null | undefined) => (s ? new Date(s).toLocaleDateString(undefined, { month: "long", day: "numeric" }) : null);
export const BEFORE_KEY = "mos-credits-before";

/**
 * Offers the credit packs. Opens by itself when a call is refused for lack of credits, and from
 * the low-balance prompt and the usage page. A pack is a one-off Stripe payment; the credits
 * arrive the moment it clears and the member can carry straight on.
 */
export function TopUpDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const s = useCreditStatus();
  const [busy, setBusy] = useState<string | null>(null);
  const empty = s.visible && s.level === "empty";
  const renews = s.visible ? date(s.credits?.trial && s.credits.trial > 0 ? s.credits.trial_ends_at : s.credits?.plan_period_end) : null;

  async function buy(key: string) {
    setBusy(key);
    try {
      try { sessionStorage.setItem(BEFORE_KEY, String(s.visible ? s.total : 0)); } catch { /* private mode */ }
      const { data, error } = await invokeEdgeFunction<any>("create-checkout", { topup: key }, TIMEOUT.INTERACTIVE);
      if (error) throw error;
      const url = (data as any)?.url;
      if (!url) throw new Error("No checkout URL returned.");
      window.location.href = url;
    } catch (e: any) {
      toast.error(await messageFromFunctionError(e, "Could not start checkout."));
      setBusy(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{empty ? "You're out of credits" : "Top up your credits"}</DialogTitle>
          <DialogDescription>
            {empty
              ? "Nothing more can be used until you add credits"
              : s.visible && s.level === "low" ? `Only ${fmtCredits(s.total)} left. Add more so you don't get stopped mid-way` : "Add credits whenever you need them"}
            {renews ? `, or wait for your plan to renew on ${renews}.` : "."}
          </DialogDescription>
        </DialogHeader>

        {s.visible && normalizePlan(s.credits?.plan) !== "free" ? (
          <>
            <div className="grid gap-2">
              {PACKS.map((p) => (
                <button key={p.key} type="button" disabled={!!busy} onClick={() => buy(p.key)}
                  className="flex items-center justify-between rounded-lg border border-border px-4 py-3 text-left hover:bg-muted/50 disabled:opacity-60">
                  <span>
                    <b className="block">{fmtCredits(p.credits)} credits</b>
                    <small className="text-muted-foreground">{money((p.price / p.credits) * 1000)} per 1,000 credits · good for 12 months</small>
                  </span>
                  <span className="flex items-center gap-2 font-semibold">
                    {busy === p.key ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                    {money(p.price)}
                  </span>
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              You pay once through Stripe and your credits are added as soon as the payment clears. Credits only work in the tools your plan includes.
            </p>
            {normalizePlan(s.credits?.plan) !== "minister" && (
              <Button asChild variant="outline" onClick={() => onOpenChange(false)}><Link to="/account?tab=plan">Or move up a plan for a bigger month</Link></Button>
            )}
          </>
        ) : (
          <Button asChild onClick={() => onOpenChange(false)}><Link to="/account?tab=plan">Choose a plan</Link></Button>
        )}
      </DialogContent>
    </Dialog>
  );
}

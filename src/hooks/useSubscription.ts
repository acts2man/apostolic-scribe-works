import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { messageFromFunctionError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import { normalizePlan, type PlanId } from "@/data/plans";

export interface SubscriptionState {
  subscribed: boolean;
  /** null means "not known yet" — never render a plan label while this is null. */
  plan: PlanId | null;
  victoryAddon: boolean;
  subscriptionEnd: string | null;
}

/**
 * The signed-in member's plan, read from the database.
 *
 * Since 2026-12-14 the stripe-webhook function writes every payment, renewal and
 * cancellation to `subscriptions`, so the database is the truth and the app no
 * longer asks Stripe on page load (check-subscription). What a plan may do is
 * enforced on the server by credits; this hook is for labels and buttons.
 */
export function useSubscription() {
  const { user, session } = useAuth();
  const [subscription, setSubscription] = useState<SubscriptionState>({
    subscribed: false,
    plan: null,
    victoryAddon: false,
    subscriptionEnd: null,
  });
  const [isOwner, setIsOwner] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const readFromDb = useCallback(async () => {
    if (!user) {
      setSubscription({ subscribed: false, plan: null, victoryAddon: false, subscriptionEnd: null });
      setIsOwner(false);
      setIsLoading(false);
      return;
    }
    try {
      const [roleRes, subRes] = await Promise.all([
        supabase.from("user_roles" as any).select("role")
          .eq("user_id", user.id).eq("role", "owner").maybeSingle(),
        supabase.from("subscriptions").select("*")
          .eq("user_id", user.id).maybeSingle(),
      ]);

      // supabase-js returns an error rather than throwing it; without this a failed read became "free".
      if (roleRes.error) throw roleRes.error;
      if (subRes.error) throw subRes.error;

      const owner = !!roleRes.data;
      setIsOwner(owner);

      if (owner) {
        // The owner is entitled without billing and must never be shown as free.
        setSubscription({ subscribed: true, plan: "minister", victoryAddon: true, subscriptionEnd: null });
      } else {
        const row = subRes.data as any;
        const plan = normalizePlan(row?.plan);
        setSubscription({
          subscribed: plan !== "free",
          plan,
          victoryAddon: !!row?.victory_addon,
          subscriptionEnd: row?.current_period_end ?? null,
        });
      }
    } catch (err) {
      // Leave plan null rather than asserting "free" on a failed read — a label
      // that is wrong is worse than a label that is absent.
      console.error("Failed to read subscription from the database:", err);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { void readFromDb(); }, [readFromDb]);

  const plan = subscription.plan;
  const isProOrAbove = plan === "believer" || plan === "minister";
  const isMinisterPlus = plan === "minister";

  /** Kept for callers; the real limit is the server's credit check. */
  const canGenerate = () => true;

  const startCheckout = async (selectedPlan: "believer" | "minister", victory = true) => {
    if (!user || !session) {
      toast.error("Please sign in first");
      return;
    }
    try {
      const { data, error } = await invokeEdgeFunction<any>(
        "create-checkout",
        { plan: selectedPlan, victory },
        TIMEOUT.INTERACTIVE,
      );
      if (error) throw error;
      if (data?.url) {
        window.location.href = data.url;
      } else {
        throw new Error(data?.error || "Could not start checkout.");
      }
    } catch (err: any) {
      toast.error(await messageFromFunctionError(err, "Could not start checkout."));
    }
  };

  const openPortal = async () => {
    if (!user || !session) return;
    try {
      const { data, error } = await invokeEdgeFunction<any>("customer-portal", {}, TIMEOUT.INTERACTIVE);
      if (error) throw error;
      if (data?.url) window.open(data.url, "_blank");
    } catch (err: any) {
      toast.error(await messageFromFunctionError(err, "Failed to open billing portal"));
    }
  };

  return {
    subscription,
    plan,
    isOwner,
    isLoading,
    isProOrAbove,
    isMinisterPlus,
    canGenerate,
    startCheckout,
    openPortal,
    refreshSubscription: readFromDb,
  };
}

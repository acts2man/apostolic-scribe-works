import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { displayError, messageFromFunctionError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

export interface SubscriptionState {
  subscribed: boolean;
  /** null means "not known yet" — never render a plan label while this is null. */
  plan: "free" | "pro" | "minister_plus" | null;
  subscriptionEnd: string | null;
}

export function useSubscription() {
  const { user, session } = useAuth();
  // plan is null until we actually know it. It used to default to "free", which
  // the header rendered immediately — so every page load announced "Free plan"
  // and then corrected itself once check-subscription answered. Consumers must
  // branch on isLoading rather than paint a guess.
  const [subscription, setSubscription] = useState<SubscriptionState>({
    subscribed: false,
    plan: null,
    subscriptionEnd: null,
  });
  const [isOwner, setIsOwner] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // FAST PATH — read entitlement straight from the database.
  //
  // Drawing the plan badge used to require a round trip to the check-subscription
  // edge function, which boots a Stripe client and calls Stripe's API. That is
  // hundreds of milliseconds to seconds before the header can show the truth, and
  // it ran every 60s per signed-in user: at any real user count, thousands of
  // needless Stripe calls an hour to render one word.
  //
  // Both facts we need are already in Postgres and RLS-scoped to the caller.
  const readFromDb = useCallback(async () => {
    if (!user) {
      setSubscription({ subscribed: false, plan: null, subscriptionEnd: null });
      setIsOwner(false);
      setIsLoading(false);
      return;
    }
    try {
      const [roleRes, subRes] = await Promise.all([
        supabase.from("user_roles" as any).select("role")
          .eq("user_id", user.id).eq("role", "owner").maybeSingle(),
        supabase.from("subscriptions").select("plan, current_period_end")
          .eq("user_id", user.id).maybeSingle(),
      ]);

      const owner = !!roleRes.data;
      setIsOwner(owner);

      if (owner) {
        // The owner is entitled without billing and must never be shown as free.
        setSubscription({ subscribed: true, plan: "minister_plus", subscriptionEnd: null });
      } else {
        const dbPlan = (subRes.data as any)?.plan as SubscriptionState["plan"] | undefined;
        setSubscription({
          subscribed: dbPlan === "pro" || dbPlan === "minister_plus",
          plan: dbPlan ?? "free",
          subscriptionEnd: (subRes.data as any)?.current_period_end ?? null,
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

  // RECONCILIATION — authoritative, and the only path that talks to Stripe.
  // Owners never need it; their entitlement is the role.
  const checkSubscription = useCallback(async () => {
    if (!session?.access_token) {
      setSubscription({ subscribed: false, plan: null, subscriptionEnd: null });
      setIsLoading(false);
      return;
    }
    try {
      const { data, error } = await invokeEdgeFunction<any>("check-subscription", {}, TIMEOUT.QUICK);
      if (error) throw error;
      setIsOwner(!!data.is_owner);
      setSubscription({
        subscribed: data.subscribed ?? false,
        plan: data.plan ?? "free",
        subscriptionEnd: data.subscription_end ?? null,
      });
    } catch (err) {
      console.error("Failed to check subscription:", err);
      // Deliberately does NOT clear the DB-sourced plan. A failed Stripe
      // reconciliation should not demote a paying user to "free" in the UI.
    } finally {
      setIsLoading(false);
    }
  }, [session?.access_token]);

  useEffect(() => {
    // Paint from the database immediately, then reconcile with Stripe once.
    readFromDb();
    const t = setTimeout(() => { void checkSubscription(); }, 1_500);
    return () => clearTimeout(t);
  }, [readFromDb, checkSubscription]);

  const plan = subscription.plan;
  const isProOrAbove = plan === "pro" || plan === "minister_plus";
  const isMinisterPlus = plan === "minister_plus";

  const canGenerate = () => {
    // Owner entitlement comes from the `owner` role in user_roles, not from a
    // hardcoded email address.
    if (isOwner) return true;
    if (isProOrAbove) return true;
    // Free users: check DB limit (handled separately in SermonBuilder)
    return true;
  };

  const startCheckout = async (selectedPlan: "pro" | "minister_plus") => {
    if (!user || !session) {
      toast.error("Please sign in first");
      return;
    }
    try {
      const { data, error } = await invokeEdgeFunction<any>(
        "create-checkout",
        { plan: selectedPlan },
        TIMEOUT.INTERACTIVE,
      );

      if (error) throw error;

      if (data?.url) {
        window.open(data.url, "_blank");
      } else {
        throw new Error(data?.error || "Could not create checkout");
      }
    } catch (err: any) {
      toast.error(displayError(err, "Failed to start checkout"));
    }
  };

  const openPortal = async () => {
    if (!user || !session) return;
    try {
      const { data, error } = await invokeEdgeFunction<any>("customer-portal", {}, TIMEOUT.INTERACTIVE);

      if (error) throw error;

      if (data?.url) {
        window.open(data.url, "_blank");
      }
    } catch (err: any) {
      // The function says things worth repeating — "No billing account found.
      // Please subscribe first." — which the generic message threw away.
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
    refreshSubscription: checkSubscription,
  };
}

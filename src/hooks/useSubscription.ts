import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { displayError, messageFromFunctionError } from "@/lib/edgeFunctionError";

export interface SubscriptionState {
  subscribed: boolean;
  plan: "free" | "pro" | "minister_plus";
  subscriptionEnd: string | null;
}

export function useSubscription() {
  const { user, session } = useAuth();
  const [subscription, setSubscription] = useState<SubscriptionState>({
    subscribed: false,
    plan: "free",
    subscriptionEnd: null,
  });
  const [isLoading, setIsLoading] = useState(true);

  const checkSubscription = useCallback(async () => {
    if (!session?.access_token) {
      setSubscription({ subscribed: false, plan: "free", subscriptionEnd: null });
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke("check-subscription", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (error) throw error;

      setSubscription({
        subscribed: data.subscribed ?? false,
        plan: data.plan ?? "free",
        subscriptionEnd: data.subscription_end ?? null,
      });
    } catch (err) {
      console.error("Failed to check subscription:", err);
    } finally {
      setIsLoading(false);
    }
  }, [session?.access_token]);

  // Check on mount, on auth change, and every 60 seconds
  useEffect(() => {
    checkSubscription();
    const interval = setInterval(checkSubscription, 60_000);
    return () => clearInterval(interval);
  }, [checkSubscription]);

  const plan = subscription.plan;
  const isProOrAbove = plan === "pro" || plan === "minister_plus";
  const isMinisterPlus = plan === "minister_plus";

  const canGenerate = () => {
    // Master account always can generate
    if (user?.email === "revtjohnson83@gmail.com") return true;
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
      const { data, error } = await supabase.functions.invoke("create-checkout", {
        headers: { Authorization: `Bearer ${session.access_token}` },
        body: { plan: selectedPlan },
      });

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
      const { data, error } = await supabase.functions.invoke("customer-portal", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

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
    isLoading,
    isProOrAbove,
    isMinisterPlus,
    canGenerate,
    startCheckout,
    openPortal,
    refreshSubscription: checkSubscription,
  };
}

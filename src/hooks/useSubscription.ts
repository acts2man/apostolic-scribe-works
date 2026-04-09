import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface Subscription {
  id: string;
  user_id: string;
  plan: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  sermon_generations_used: number;
  sermon_generations_limit: number;
  current_period_start: string | null;
  current_period_end: string | null;
}

export function useSubscription() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: subscription, isLoading } = useQuery({
    queryKey: ["subscription", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data as Subscription | null;
    },
    enabled: !!user,
  });

  const plan = subscription?.plan || "free";
  const isProOrAbove = plan === "pro" || plan === "minister_plus";
  const isMinisterPlus = plan === "minister_plus";

  const canGenerate = () => {
    if (!subscription) return false;
    if (subscription.sermon_generations_limit === -1) return true; // unlimited
    return subscription.sermon_generations_used < subscription.sermon_generations_limit;
  };

  const generationsRemaining = () => {
    if (!subscription) return 0;
    if (subscription.sermon_generations_limit === -1) return Infinity;
    return Math.max(0, subscription.sermon_generations_limit - subscription.sermon_generations_used);
  };

  const incrementUsage = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase
        .from("subscriptions")
        .update({ sermon_generations_used: (subscription?.sermon_generations_used ?? 0) + 1 })
        .eq("user_id", user.id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["subscription"] }),
  });

  const startCheckout = async (selectedPlan: "pro" | "minister_plus") => {
    if (!user) {
      toast.error("Please sign in first");
      return;
    }
    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/stripe-checkout`;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          action: "create-checkout",
          plan: selectedPlan,
          userId: user.id,
          email: user.email,
        }),
      });
      const data = await resp.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error(data.error || "Could not create checkout");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to start checkout");
    }
  };

  const openPortal = async () => {
    if (!user) return;
    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/stripe-checkout`;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          action: "create-portal",
          userId: user.id,
        }),
      });
      const data = await resp.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err: any) {
      toast.error("Failed to open billing portal");
    }
  };

  return {
    subscription,
    plan,
    isLoading,
    isProOrAbove,
    isMinisterPlus,
    canGenerate,
    generationsRemaining,
    incrementUsage,
    startCheckout,
    openPortal,
  };
}

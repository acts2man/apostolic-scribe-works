import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import { referralCheckoutFields } from "@/lib/referral";

/**
 * Buying and changing a plan. New plans start in Stripe Checkout (create-checkout);
 * a member who already pays changes plan on the subscription they have
 * (manage-plan), so the price is prorated and they are never billed twice.
 *
 * Until Stripe is connected the server says payments are not ready, and every
 * screen shows "coming soon" instead of an error.
 */

export type Billing = "month" | "year";

export interface PlanStatus {
  payments_ready: boolean;
  victory_ready?: boolean;
  /** Yearly prices are set up in Stripe. */
  yearly_ready?: boolean;
  plan: string;
  victory: boolean;
  /** How the current plan is billed. Older servers leave it out: read that as monthly. */
  billing?: Billing;
  /** free | trialing | active | past_due */
  status: string;
  trial_end: string | null;
  period_end: string | null;
  cancel_at_period_end: boolean;
  has_billing_account: boolean;
  /** A lasting discount on the subscription (founding testers: 50, Skool members: 30). */
  percent_off?: number;
  /** The Skool members' price: monthly plans only. */
  skool?: boolean;
  /** Set once that discount is ending: the first bill at the normal price. */
  skool_full_price_on?: string | null;
}

export interface PlanPreview {
  trialing: boolean;
  move_up: boolean;
  /** cents charged today (prorated); 0 in a trial or when moving down */
  due_now: number;
  /** cents each billing period after the change (a month, or a year when billing is "year") */
  monthly: number;
  billing?: Billing;
  currency: string;
}

/** ok with data, or not ok with a message for the member (and the server's code). */
export interface BillingResult<T = unknown> { ok: boolean; data?: T; code?: string; message?: string; invoiceUrl?: string | null }

async function call<T>(fn: string, body: Record<string, unknown>): Promise<BillingResult<T>> {
  const { data, error } = await invokeEdgeFunction<any>(fn, body, TIMEOUT.INTERACTIVE);
  if (error) return { ok: false, code: error.code, message: error.message };
  if (data && data.ok === false) return { ok: false, code: data.code, message: data.error ?? "That could not be done.", invoiceUrl: data.invoice_url };
  return { ok: true, data: data as T };
}

/** Whether payments are switched on. Works signed out too (the pricing page). */
export function useBillingReady() {
  return useQuery({
    queryKey: ["billing-ready"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const r = await call<{ payments_ready: boolean; victory_ready: boolean; yearly_ready?: boolean }>("manage-plan", { action: "ready" });
      // If the question itself fails, say "not ready" rather than offer a checkout that will fail.
      return r.ok ? r.data : { payments_ready: false, victory_ready: false, yearly_ready: false };
    },
  });
}

export function usePlanStatus() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["plan-status", user?.id],
    enabled: !!user,
    staleTime: 15_000,
    queryFn: async (): Promise<PlanStatus> => {
      const r = await call<PlanStatus>("manage-plan", { action: "status" });
      if (!r.ok) throw new Error(r.message);
      return r.data;
    },
  });
}

export function usePlanActions() {
  const qc = useQueryClient();
  const { user } = useAuth();

  /** Everything that shows the plan: menus, guards, credits, the plan page. */
  const refreshAll = useCallback(async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["plan-status"] }),
      qc.invalidateQueries({ queryKey: ["my-credits"] }),
      qc.invalidateQueries({ queryKey: ["my-account"] }),
      qc.invalidateQueries({ queryKey: ["my-founder"] }),
    ]);
  }, [qc]);

  const checkout = useCallback(async (plan: "believer" | "minister", victory: boolean, billing: Billing = "month") => {
    const r = await call<{ url: string }>("create-checkout", { plan, victory, billing, ...referralCheckoutFields() });
    if (r.ok && r.data?.url) window.location.href = r.data.url;
    return r;
  }, []);

  const buyPack = useCallback(async (topup: string) => {
    const r = await call<{ url: string }>("create-checkout", { topup });
    if (r.ok && r.data?.url) window.location.href = r.data.url;
    return r;
  }, []);

  const preview = useCallback((plan: "believer" | "minister", victory: boolean, billing?: Billing) =>
    call<PlanPreview>("manage-plan", { action: "preview", plan, victory, ...(billing ? { billing } : {}) }), []);

  const change = useCallback(async (plan: "believer" | "minister", victory: boolean, billing?: Billing) => {
    const r = await call<{ plan: string }>("manage-plan", { action: "change", plan, victory, ...(billing ? { billing } : {}) });
    if (r.ok) await refreshAll();
    return r;
  }, [refreshAll]);

  const setCancelled = useCallback(async (cancel: boolean) => {
    const r = await call("manage-plan", { action: cancel ? "cancel" : "resume" });
    if (r.ok) await refreshAll();
    return r;
  }, [refreshAll]);

  const openBilling = useCallback(async () => {
    const r = await call<{ url: string }>("customer-portal", {});
    if (r.ok && r.data?.url) window.location.href = r.data.url;
    return r;
  }, []);

  return { checkout, buyPack, preview, change, setCancelled, openBilling, refreshAll, signedIn: !!user };
}

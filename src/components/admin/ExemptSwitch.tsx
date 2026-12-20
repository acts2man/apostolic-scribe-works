import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { displayError } from "@/lib/edgeFunctionError";

interface ExemptStatus { unlimited: boolean; plan: string; victory_addon: boolean; stripe: boolean }

/**
 * Admin: an exempt account (owner, 2026-12-20). Not an admin and not billed: the member gets
 * the chosen plan's tools (and Walk in Victory if ticked) with no credit cap.
 */
export function ExemptSwitch({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [plan, setPlan] = useState<"believer" | "minister">("believer");
  const [victory, setVictory] = useState(true);
  const { data } = useQuery({
    queryKey: ["admin-exempt", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_exempt_status" as any, { p_user: userId });
      if (error) throw error;
      return data as unknown as ExemptStatus;
    },
  });
  const on = !!data?.unlimited;
  async function set(next: boolean) {
    const { error } = await supabase.rpc("admin_set_exempt" as any, { p_user: userId, p_on: next, p_plan: plan, p_victory: victory });
    if (error) return toast.error(displayError(error, "That did not save."));
    toast.success(next ? "Exempt account switched on." : "Exempt account switched off.");
    qc.invalidateQueries({ queryKey: ["admin-exempt", userId] });
  }
  const planName = data?.plan === "minister" ? "Minister" : data?.plan === "believer" ? "Believer" : "Free";
  return (
    <Card className="p-5">
      <h3 className="font-serif text-lg mb-1">Exempt account</h3>
      <p className="text-xs text-muted-foreground mb-3">
        Not an admin and never billed. The member gets the tools of the plan chosen here, and Walk in Victory if ticked,
        with no credit limit. What they use is still recorded as cost under API usage. Switching it off puts the credit
        limit back and, if they have no paid subscription, returns them to Free.
      </p>
      <p className="text-sm mb-3">
        {on ? `On · ${planName}${data?.victory_addon ? " + Walk in Victory" : ""}` : "Off"}
        {data?.stripe ? " · has a paid subscription, so Stripe keeps setting the plan" : ""}
      </p>
      {!on && (
        <div className="flex flex-wrap items-center gap-3 mb-3 text-sm">
          <label className="flex items-center gap-2">
            Plan
            <select className="border rounded px-2 py-1 bg-background" value={plan} onChange={(e) => setPlan(e.target.value as "believer" | "minister")}>
              <option value="believer">Believer (Reader + Study Engine)</option>
              <option value="minister">Minister (everything)</option>
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={victory} onChange={(e) => setVictory(e.target.checked)} />
            Walk in Victory
          </label>
        </div>
      )}
      <Button size="sm" variant={on ? "outline" : "default"} onClick={() => set(!on)}>
        {on ? "Switch off" : "Make exempt"}
      </Button>
    </Card>
  );
}

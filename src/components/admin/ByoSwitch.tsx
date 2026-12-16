import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { displayError } from "@/lib/edgeFunctionError";

/** Admin: invite a member to the own-key plan (they then see "Own key" in their account). */
export function ByoSwitch({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-byo", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_byo_users" as any);
      if (error) throw error;
      return ((data ?? []) as { user_id: string; eligible: boolean; has_key: boolean; active: boolean }[]).find((r) => r.user_id === userId) ?? null;
    },
  });
  const eligible = !!data?.eligible;
  async function set(next: boolean) {
    const { error } = await supabase.rpc("admin_set_byo" as any, { p_user: userId, p_eligible: next });
    if (error) return toast.error(displayError(error, "That did not save."));
    toast.success(next ? "Invited to the own-key plan." : "Own-key invitation removed.");
    qc.invalidateQueries({ queryKey: ["admin-byo", userId] });
  }
  return (
    <Card className="p-5">
      <h3 className="font-serif text-lg mb-1">Own-key plan (by invitation)</h3>
      <p className="text-xs text-muted-foreground mb-3">
        When on, this member sees an "Own key" tab in My account: the platform-fee price, a savings estimate, a place to save their own Anthropic key and a Start my subscription button.
        Nothing changes for them until they subscribe. Once they do, their AI calls use their key and cost us nothing, and no credits are taken for them.
      </p>
      <p className="text-sm mb-3">
        {eligible ? "Invited" : "Not invited"}
        {data?.has_key ? " · key saved" : ""}{data?.active ? " · subscription active" : ""}
      </p>
      <Button size="sm" variant={eligible ? "outline" : "default"} onClick={() => set(!eligible)}>
        {eligible ? "Remove invitation" : "Invite to own-key plan"}
      </Button>
    </Card>
  );
}

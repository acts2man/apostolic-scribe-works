import { useState } from "react";
import { Clock, Save, Trash2, Eye, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { GeneratedSermon } from "@/hooks/useSermonGeneration";

interface VersionHistoryProps {
  sermonId?: string;
  currentContent: GeneratedSermon;
  onRestore: (content: GeneratedSermon) => void;
}

export default function VersionHistory({ sermonId, currentContent, onRestore }: VersionHistoryProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [label, setLabel] = useState("Draft");
  const [isSaving, setIsSaving] = useState(false);

  const { data: versions = [], isLoading } = useQuery({
    queryKey: ["sermon-versions", sermonId],
    queryFn: async () => {
      if (!sermonId) return [];
      const { data, error } = await supabase
        .from("sermon_versions")
        .select("*")
        .eq("sermon_id", sermonId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!sermonId && !!user,
  });

  const deleteVersion = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("sermon_versions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sermon-versions", sermonId] });
      toast.success("Version removed");
    },
  });

  const handleSaveVersion = async () => {
    if (!user || !sermonId) {
      toast.error("Save the sermon first before creating versions");
      return;
    }
    setIsSaving(true);
    try {
      const { error } = await supabase.from("sermon_versions").insert({
        sermon_id: sermonId,
        user_id: user.id,
        version_label: label || "Draft",
        content: currentContent as any,
      });
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["sermon-versions", sermonId] });
      toast.success(`Version "${label}" saved`);
      setLabel("Draft");
    } catch {
      toast.error("Failed to save version");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="glass-card p-5 space-y-4">
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-[0.15em] flex items-center gap-1.5">
        <Clock className="h-3.5 w-3.5 text-accent" /> Version History
      </h3>

      {/* Save new version */}
      <div className="flex gap-2">
        <Input
          placeholder="Version label (e.g., Final Draft)"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className="text-sm h-9"
        />
        <Button
          size="sm"
          className="bg-accent text-accent-foreground hover:bg-accent/90 shrink-0"
          onClick={handleSaveVersion}
          disabled={isSaving || !sermonId}
        >
          {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5 mr-1" />}
          Save Version
        </Button>
      </div>

      {!sermonId && (
        <p className="text-xs text-muted-foreground">Save the sermon first to enable version tracking.</p>
      )}

      {/* Version list */}
      {isLoading ? (
        <div className="flex justify-center py-4">
          <Loader2 className="h-4 w-4 animate-spin text-accent" />
        </div>
      ) : versions.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-3">No saved versions yet.</p>
      ) : (
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {versions.map((v: any) => (
            <div
              key={v.id}
              className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
            >
              <div>
                <p className="text-sm font-medium text-foreground">{v.version_label}</p>
                <p className="text-[10px] text-muted-foreground">
                  {new Date(v.created_at).toLocaleDateString()} at {new Date(v.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => onRestore(v.content as GeneratedSermon)}
                >
                  <Eye className="h-3 w-3 mr-1" /> Restore
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-destructive hover:text-destructive"
                  onClick={() => deleteVersion.mutate(v.id)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

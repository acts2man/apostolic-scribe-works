import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface Profile {
  id: string;
  user_id: string;
  /** The member's full name. */
  display_name: string | null;
  /** Pastor, Bishop, Evangelist… (null = none). The Overview greets them by title + last name. */
  ministerial_title: string | null;
  avatar_url: string | null;
  role: string;
  /** Every answer to "How will you use MinistryOS?" (2026-12-20); role is the first of them. */
  roles?: string[] | null;
  intent: string;
  preaching_style: string | null;
  /** Default context depth for generation: "quick" | "standard" | "full". */
  context_tier: string | null;
  /** Sermon writer: "standard" | "high". Sets credits per draft with context_tier. */
  writing_complexity: string | null;
  /** Max knowledge base entries this account may hold. NULL = unlimited (grandfathered). */
  kb_entry_limit: number | null;
  experience_level: string | null;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

type ProfileUpdates = Partial<Pick<Profile, "display_name" | "ministerial_title" | "avatar_url" | "role" | "preaching_style" | "context_tier" | "writing_complexity">>;

export function useProfile() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: profile, isLoading, isFetching, refetch, error } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as Profile | null;
    },
    enabled: !!user,
  });

  const updateProfile = useMutation({
    mutationFn: async (updates: ProfileUpdates) => {
      if (!user) throw new Error("Not authenticated");

      const payload = { user_id: user.id, ...updates } as any;

      const { data, error } = await supabase
        .from("profiles")
        .upsert(payload, { onConflict: "user_id" })
        .select("*")
        .single();

      if (error) throw error;

      return data as unknown as Profile;
    },
    onSuccess: (savedProfile) => {
      queryClient.setQueryData(["profile", user?.id], savedProfile);
      queryClient.invalidateQueries({ queryKey: ["profile", user?.id] });
    },
  });

  const uploadAvatar = async (file: File) => {
    if (!user) return;
    const ext = file.name.split(".").pop() || "png";
    const path = `${user.id}/avatar.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, file, { upsert: true });

    if (uploadError) {
      toast.error("Failed to upload image");
      throw uploadError;
    }

    const { data: { publicUrl } } = supabase.storage
      .from("avatars")
      .getPublicUrl(path);

    // Add cache-buster
    const url = `${publicUrl}?t=${Date.now()}`;
    try {
      await updateProfile.mutateAsync({ avatar_url: url });
    } catch (error) {
      toast.error("Failed to save profile image");
      throw error;
    }

    toast.success("Profile image updated");
  };

  return { error, profile, isLoading, isFetching, refetch, updateProfile, uploadAvatar };
}

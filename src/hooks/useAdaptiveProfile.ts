import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface AdaptiveProfileSummary {
  role: string;
  preaching_style: string;
  study_depth: string;
  preferred_output: string;
  growth_trajectory: string;
  overall_confidence: number;
  total_interactions: number;
  domains: Record<string, { value: string; confidence: number }>;
}

export interface AdaptiveProfile {
  id: string;
  user_id: string;
  role_profile: any;
  input_preference_profile: any;
  preaching_mind_profile: any;
  study_profile: any;
  message_build_profile: any;
  doctrinal_sensitivity_profile: any;
  formation_profile: any;
  correction_preference_profile: any;
  confidence_scores: any;
  starter_template: string | null;
  profile_version: number;
  total_interactions: number;
}

export function useAdaptiveProfile() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: profile, isLoading, error } = useQuery({
    queryKey: ["adaptive-profile", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("adaptive-profile", {
        body: { action: "get_profile" },
      });
      if (error) throw error;
      return data?.profile as AdaptiveProfile | null;
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ["adaptive-profile-summary", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("adaptive-profile", {
        body: { action: "get_summary" },
      });
      if (error) throw error;
      return data?.summary as AdaptiveProfileSummary | null;
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  const sendSignal = useMutation({
    mutationFn: async (params: { signal_type: string; signal_data?: any }) => {
      const { data, error } = await supabase.functions.invoke("adaptive-profile", {
        body: { action: "update_signal", ...params },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["adaptive-profile", user?.id] });
      queryClient.invalidateQueries({ queryKey: ["adaptive-profile-summary", user?.id] });
    },
  });

  const setTemplate = useMutation({
    mutationFn: async (template_id: string) => {
      const { data, error } = await supabase.functions.invoke("adaptive-profile", {
        body: { action: "set_template", template_id },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["adaptive-profile", user?.id] });
      queryClient.invalidateQueries({ queryKey: ["adaptive-profile-summary", user?.id] });
      toast.success("Profile template applied");
    },
  });

  const learnFromCorrections = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("adaptive-profile", {
        body: { action: "learn_from_corrections" },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["adaptive-profile", user?.id] });
      queryClient.invalidateQueries({ queryKey: ["adaptive-profile-summary", user?.id] });
      toast.success(`Learned from ${data?.learned || 0} corrections`);
    },
  });

  const learnFromHistory = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("adaptive-profile", {
        body: { action: "learn_from_history" },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["adaptive-profile", user?.id] });
      queryClient.invalidateQueries({ queryKey: ["adaptive-profile-summary", user?.id] });
      toast.success(`Learned from ${data?.learned || 0} past items`);
    },
  });

  const { data: voiceLeaning, isLoading: leaningLoading } = useQuery({
    queryKey: ["voice-leaning", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("adaptive-profile", {
        body: { action: "get_voice_leaning" },
      });
      if (error) throw error;
      return data?.voice_leaning || null;
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  return {
    error,
    profile,
    summary,
    voiceLeaning,
    isLoading: isLoading || summaryLoading || leaningLoading,
    sendSignal,
    setTemplate,
    learnFromCorrections,
    learnFromHistory,
  };
}

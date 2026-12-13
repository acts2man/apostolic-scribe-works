import { displayError } from "@/lib/edgeFunctionError";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import type { AreaTeaching, AreaProgressionStep } from "@/hooks/useAreaTeachings";
import {
  defaultProgress,
  advanceLadderPractice,
  advanceVigilance,
  advanceReflection,
  applyLadderStepUp,
  applyCommitment,
  applyMilestone,
  ladderStepUpAvailable,
  outcomeMessage,
  isSamePeriod,
  type AnyProgress,
  type Cadence,
  type LadderProgress,
  type VigilanceProgress,
  type CommitmentProgress,
  type ReflectionProgress,
  type Outcome,
} from "@/lib/victoryWalkEngine";

// Ladders whose rungs are escalating levels (offer a step-up invitation).
// "the-word" is a study-method ladder — it never steps up.
const ESCALATING_LADDERS = new Set(["prayer"]);

export interface AreaPlan {
  id: string;
  user_id: string;
  area_slug: string;
  archetype: string;
  progress: AnyProgress;
  last_activity_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AreaActivity {
  id: string;
  area_slug: string;
  event_type: string;
  detail: Record<string, any> | null;
  created_at: string;
}

export interface WalkArea {
  teaching: AreaTeaching;
  plan: AreaPlan | null;
  progress: AnyProgress;
  archetype: string;
  cadence: Cadence;
  escalating: boolean;
  rungs: AreaProgressionStep[];
  stepUpAvailable: boolean;
  nextRungTitle: string | null;
  practicedThisPeriod: boolean;
}

function resolveCadence(t: AreaTeaching): Cadence {
  const c = String(t.practice?.cadence ?? "").toLowerCase();
  if (c === "weekly") return "weekly";
  if (c === "daily") return "daily";
  // Fallbacks until the cadence is authored: the-word/submission are weekly.
  if (t.slug === "the-word" || t.slug === "submission") return "weekly";
  if (t.archetype === "reflection") return "weekly";
  return "daily";
}

export function useVictoryWalk() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const uid = user?.id;

  // Teachings + plans, ensuring a plan row exists for every published area.
  const walk = useQuery({
    queryKey: ["victory-walk", uid],
    enabled: !!uid,
    queryFn: async () => {
      const { data: teachingsRaw, error: tErr } = await supabase
        .from("victory_area_teachings" as any)
        .select("*")
        .eq("is_published", true)
        .order("display_order", { ascending: true });
      if (tErr) throw tErr;
      const teachings = (teachingsRaw ?? []) as unknown as AreaTeaching[];

      const readPlans = async () => {
        const { data, error } = await supabase
          .from("victory_area_plans" as any)
          .select("*")
          .eq("user_id", uid);
        if (error) throw error;
        return (data ?? []) as unknown as AreaPlan[];
      };

      let plans = await readPlans();
      const have = new Set(plans.map((p) => p.area_slug));
      const missing = teachings.filter((t) => !have.has(t.slug));
      if (missing.length > 0) {
        // Insert only the missing ones — never overwrite existing progress.
        await supabase
          .from("victory_area_plans" as any)
          .upsert(
            missing.map((t) => ({
              user_id: uid,
              area_slug: t.slug,
              archetype: t.archetype,
              progress: defaultProgress(t.archetype),
              last_activity_at: null,
            })),
            { onConflict: "user_id,area_slug", ignoreDuplicates: true },
          );
        plans = await readPlans();
      }

      return { teachings, plans };
    },
  });

  const activity = useQuery({
    queryKey: ["victory-walk-activity", uid],
    enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("victory_area_activity" as any)
        .select("id, area_slug, event_type, detail, created_at")
        .eq("user_id", uid)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as unknown as AreaActivity[];
    },
  });

  const areas: WalkArea[] = (walk.data?.teachings ?? []).map((teaching) => {
    const plan = (walk.data?.plans ?? []).find((p) => p.area_slug === teaching.slug) ?? null;
    const progress = (plan?.progress ?? defaultProgress(teaching.archetype)) as AnyProgress;
    const rungs = Array.isArray(teaching.progression) ? teaching.progression : [];
    const escalating = teaching.archetype === "ladder" && ESCALATING_LADDERS.has(teaching.slug);
    const stepUpAvailable =
      escalating && ladderStepUpAvailable(progress as unknown as LadderProgress, rungs.length, escalating);
    const lvl = Number((progress as any)?.current_level ?? 0);
    const cadence = resolveCadence(teaching);
    // Has this area's cadence action already been done this period? Commitments
    // have no recurring action, so they're never "due" in the daily/weekly sense.
    const lastForPeriod =
      teaching.archetype === "reflection"
        ? (progress as any)?.last_reflected_on
        : (progress as any)?.last_practiced_on;
    const practicedThisPeriod =
      teaching.archetype === "commitment" ? false : isSamePeriod(lastForPeriod, cadence);
    return {
      teaching,
      plan,
      progress,
      archetype: teaching.archetype,
      cadence,
      escalating,
      rungs,
      stepUpAvailable,
      nextRungTitle: rungs[lvl + 1]?.title ?? null,
      practicedThisPeriod,
    };
  });

  const findArea = (slug: string) => areas.find((a) => a.teaching.slug === slug);

  async function persist(slug: string, progress: AnyProgress, eventType: string, detail: Record<string, any>) {
    // Update the plan and read its id back — activity.plan_id is NOT NULL (FK to
    // victory_area_plans), and (user_id, area_slug) is unique, so this is always
    // the correct current plan id.
    const { data: planRow, error: upErr } = await supabase
      .from("victory_area_plans" as any)
      .update({ progress, last_activity_at: new Date().toISOString() })
      .eq("user_id", uid)
      .eq("area_slug", slug)
      .select("id")
      .single();
    if (upErr) throw upErr;
    await supabase
      .from("victory_area_activity" as any)
      .insert({ user_id: uid, plan_id: (planRow as any).id, area_slug: slug, event_type: eventType, detail });
  }

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["victory-walk", uid] });
    qc.invalidateQueries({ queryKey: ["victory-walk-activity", uid] });
  };

  // ── Actions ──
  const logPractice = useMutation({
    mutationFn: async ({ slug, detail }: { slug: string; detail?: Record<string, any> }) => {
      const area = findArea(slug);
      if (!area) throw new Error("Area not found");

      if (area.archetype === "ladder") {
        const { progress, outcome } = advanceLadderPractice(area.progress as unknown as LadderProgress, area.cadence);
        if (outcome === "already") return { outcome, area };
        await persist(slug, progress as unknown as AnyProgress, "practice", { ...detail, cadence: area.cadence });
        return { outcome, area };
      }
      if (area.archetype === "daily-vigilance") {
        const { progress, outcome } = advanceVigilance(area.progress as unknown as VigilanceProgress);
        if (outcome === "already") return { outcome, area };
        await persist(slug, progress as unknown as AnyProgress, "practice", detail ?? {});
        return { outcome, area };
      }
      if (area.archetype === "reflection") {
        const { progress, outcome } = advanceReflection(area.progress as unknown as ReflectionProgress);
        if (outcome === "already") return { outcome, area };
        await persist(slug, progress as unknown as AnyProgress, "reflection", detail ?? {});
        return { outcome, area };
      }
      throw new Error("This area has no practice action");
    },
    onSuccess: ({ outcome }) => {
      toast[outcome === "already" ? "info" : "success"](outcomeMessage(outcome as Outcome));
      invalidate();
    },
    onError: (e: any) => toast.error(displayError(e, "Couldn't log that just now")),
  });

  const confirmStepUp = useMutation({
    mutationFn: async (slug: string) => {
      const area = findArea(slug);
      if (!area) throw new Error("Area not found");
      const next = applyLadderStepUp(area.progress as unknown as LadderProgress);
      await persist(slug, next as unknown as AnyProgress, "level_up", {
        to_level: next.current_level,
        rung: area.rungs[next.current_level]?.title ?? null,
      });
    },
    onSuccess: () => {
      toast.success(outcomeMessage("leveled_up"));
      invalidate();
    },
    onError: (e: any) => toast.error(displayError(e, "Couldn't step up just now")),
  });

  const recordCommitment = useMutation({
    mutationFn: async ({ slug, text }: { slug: string; text: string }) => {
      const area = findArea(slug);
      if (!area) throw new Error("Area not found");
      const next = applyCommitment(area.progress as unknown as CommitmentProgress, text);
      await persist(slug, next as unknown as AnyProgress, "commitment", { commitment_text: text });
    },
    onSuccess: () => { toast.success(outcomeMessage("recorded")); invalidate(); },
    onError: (e: any) => toast.error(displayError(e, "Couldn't record that just now")),
  });

  const addMilestone = useMutation({
    mutationFn: async ({ slug, text }: { slug: string; text: string }) => {
      const area = findArea(slug);
      if (!area) throw new Error("Area not found");
      const next = applyMilestone(area.progress as unknown as CommitmentProgress, text);
      await persist(slug, next as unknown as AnyProgress, "milestone", { text });
    },
    onSuccess: () => { toast.success(outcomeMessage("recorded")); invalidate(); },
    onError: (e: any) => toast.error(displayError(e, "Couldn't add that milestone just now")),
  });

  // Michael writes to the record.
  //
  // The check-in table held one row in eight months, because it asked the user
  // to do a second time, in a form, what they had already done in conversation.
  // Telling Michael how your spirit is IS the check-in: the first thing you say
  // to him on a given day lands as a reflection on Ruling Your Spirit. Quiet on
  // purpose — no toast, and no second row if you keep talking.
  const logConversation = useMutation({
    mutationFn: async (text: string) => {
      const slug = "ruling-your-spirit";
      const area = findArea(slug);
      if (!area) return { logged: false };
      const already = (activity.data ?? []).some(
        (e) => e.area_slug === slug && isSamePeriod(e.created_at, "daily"),
      );
      if (already) return { logged: false };
      const { progress, outcome } = advanceReflection(
        area.progress as unknown as ReflectionProgress,
      );
      if (outcome === "already") return { logged: false };
      await persist(slug, progress as unknown as AnyProgress, "reflection", {
        source: "companion",
        said: text.slice(0, 400),
      });
      return { logged: true };
    },
    onSuccess: ({ logged }) => {
      if (logged) invalidate();
    },
    // Silent on failure: the conversation itself must never look broken because
    // the record did not take.
    onError: () => undefined,
  });

  // Record/refresh THIS WEEK'S study detail WITHOUT moving the streak. Updates the
  // existing this-week 'practice' event's detail, or inserts a detail-carrying event
  // if none exists. Never touches consistency / total_practices / current_level /
  // last_practiced_on — those belong to the once-per-week logPractice path.
  const saveWordStudyDetail = useMutation({
    mutationFn: async ({ slug, detail }: { slug: string; detail: Record<string, any> }) => {
      const events = activity.data ?? [];
      const existing = events.find(
        (e) => e.area_slug === slug && e.event_type === "practice" && isSamePeriod(e.created_at, "weekly"),
      );
      if (existing) {
        const { error } = await supabase
          .from("victory_area_activity" as any)
          .update({ detail })
          .eq("id", existing.id)
          .eq("user_id", uid);
        if (error) throw error;
        return;
      }
      // No event this week yet — insert a detail-carrying practice event (no progress change).
      const { data: planRow, error: pErr } = await supabase
        .from("victory_area_plans" as any)
        .select("id")
        .eq("user_id", uid)
        .eq("area_slug", slug)
        .single();
      if (pErr) throw pErr;
      const { error } = await supabase
        .from("victory_area_activity" as any)
        .insert({ user_id: uid, plan_id: (planRow as any).id, area_slug: slug, event_type: "practice", detail });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("This week's study saved");
      invalidate();
    },
    onError: (e: any) => toast.error(displayError(e, "Couldn't save that just now")),
  });

  return {
    areas,
    activity: activity.data ?? [],
    isLoading: walk.isLoading,
    // Two independent queries back this hook; surface whichever failed so the
    // caller can tell a load failure apart from a genuinely empty walk.
    error: walk.error ?? activity.error,
    // Both queries are refetched together: either can be the one that failed,
    // and a partial retry would leave the page half-stale.
    refetch: () => Promise.all([walk.refetch(), activity.refetch()]),
    logPractice,
    logConversation,
    confirmStepUp,
    recordCommitment,
    addMilestone,
    saveWordStudyDetail,
  };
}

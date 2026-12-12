import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams, useNavigate, useLocation } from "react-router-dom";
import { Loader2, Save, Monitor, List, Eye, Cross, Mic, ChevronDown, BarChart3, Check, AlertTriangle, MessageSquare, FileText, ScrollText, Compass, Plus } from "lucide-react";
import WorkspaceModeSwitcher, { type WorkspaceMode } from "@/components/sermon-builder/workspace/WorkspaceModeSwitcher";
import OutlineMode from "@/components/sermon-builder/workspace/OutlineMode";

import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import MySermonsView from "@/components/sermon-builder/MySermonsView";
import SermonProgress from "@/components/sermon-builder/SermonProgress";
import StarterTemplateSelector from "@/components/sermon-builder/StarterTemplateSelector";
import SermonEditor from "@/components/sermon-builder/editor/SermonEditor";
import PreachingMode from "@/components/sermon-builder/PreachingMode";
import VersionHistory from "@/components/sermon-builder/VersionHistory";
import ComparisonView from "@/components/sermon-builder/ComparisonView";
import WhyThisWasBuiltThisWay from "@/components/sermon-builder/WhyThisWasBuiltThisWay";
import CoachPanel from "@/components/sermon-builder/workspace/CoachPanel";
import ManuscriptEditor from "@/components/manuscript/ManuscriptEditor";
import DraftCanvas, { initSectionsFromSermon, type DraftSection } from "@/components/sermon-builder/workspace/DraftCanvas";
import { useSermonGeneration, type GeneratedSermon } from "@/hooks/useSermonGeneration";
import { useSermons, type SermonRow } from "@/hooks/useSermons";
import { useProfile } from "@/hooks/useProfile";
import { useSubscription } from "@/hooks/useSubscription";
import { useVoiceProfile } from "@/hooks/useVoiceProfile";
import { useWorkspaceSession } from "@/hooks/useWorkspaceSession";
import { useAuth } from "@/contexts/AuthContext";
import { useCorrectionMemory } from "@/hooks/useCorrectionMemory";
import { supabase } from "@/integrations/supabase/client";
import GenerationLimitPrompt from "@/components/GenerationLimitPrompt";
import type { StarterTemplate } from "@/data/starterTemplates";
import { parseSermonIntoSections, PARSED_TO_DRAFT_ID } from "@/lib/parseSermonSections";
import MobileSermonBuilder from "@/components/sermon-builder/mobile/MobileSermonBuilder";
import StylePicker from "@/components/sermon-builder/StylePicker";
import DepthPicker, { type ContextTierValue } from "@/components/sermon-builder/DepthPicker";
import MobilePreachMode from "@/components/sermon-builder/mobile/MobilePreachMode";
import { useMobileNav } from "@/contexts/MobileNavContext";
import { displayError } from "@/lib/edgeFunctionError";

const PROGRESS_LABELS = ["Burden", "Structure", "Revelation", "Draft", "Voice", "Validate", "Format"];
// When step N begins (ms after generation starts)
const PROGRESS_TIMINGS_MS = [0, 4000, 8000, 14000, 20000, 26000, 32000];

type SermonContentWithManuscript = GeneratedSermon & {
  // Per-sermon preaching style lives here (JSONB), NOT in the dedicated
  // sermons.preaching_style column — see buildPersistedSermonContent for why.
  preaching_style?: string | null;
  manuscript?: {
    title?: string;
    anchorStatement?: string;
    sections?: DraftSection[];
    updated_at?: string;
  };
};

export default function SermonBuilder() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const view = searchParams.get("view");
  const initialScripture = searchParams.get("scripture");

  const fromStudy = (location.state as any)?.fromStudy;
  const fromNotes = (location.state as any)?.fromNotes;

  const { profile: voiceProfileData, isLoading: isVoiceProfileLoading } = useVoiceProfile();
  const [selectedStarterTemplate, setSelectedStarterTemplate] = useState<StarterTemplate | null>(null);
  const [activeSermonId, setActiveSermonId] = useState<string | null>(null);
  // [DIAG] temporary — cold-load tracing; remove once the bug is found.
  const prevActiveSermonIdRef = useRef<string | null | undefined>(undefined);
  // Preach is an in-place overlay (not a route) so SermonBuilder + CoachPanel + the
  // TipTap editor never unmount. This is the root-cause fix for both the save race
  // (Bug A) and the Message Assistant conversation loss (Bug B).
  const [preachOverlayOpen, setPreachOverlayOpen] = useState(false);

  const {
    isGenerating, generationPhase, generationStep,
    sermon, setSermon,
    generateSermon, simpleGenerate, recoverRecentJob,
  } = useSermonGeneration();
  const { sermons, saveSermon, updateSermon, silentUpdateSermon, deleteSermon } = useSermons();
  const { canGenerate } = useSubscription();
  const { user } = useAuth();
  const { submitRevisionComparison } = useCorrectionMemory();

  // ── Preaching style (Phase 1 skeleton — all styles route to the revelatory
  // scaffold for now, so this changes nothing about generation yet). ──────────
  const { profile, updateProfile, isLoading: isProfileLoading } = useProfile();
  const [perSermonStyle, setPerSermonStyle] = useState<string | null>(null);
  const [activeStyle, setActiveStyle] = useState<string | null>(null);
  const [styleNeeded, setStyleNeeded] = useState(false);
  const pendingBuildRef = useRef<((style: string) => void) | null>(null);
  // One resolution order, used everywhere a style is read (picker display + build
  // gate): an explicit per-sermon pick wins, then the style the loaded/built sermon
  // carries (activeStyle), then the profile default. activeStyle MUST be in this
  // chain — it's what handleLoadSermon restores and what buildPersistedSermonContent
  // writes; leaving it out is why a saved style never showed back in the picker on
  // reload (it fell through to the profile default) and looked unsaved.
  const effectiveStyle = perSermonStyle ?? activeStyle ?? profile?.preaching_style ?? null;

  // ── MESSAGE DEPTH ── how much of the preacher's own corpus the engine reads.
  // Same resolution shape as the style: a per-message pick wins, then the saved
  // profile default, then "standard". Unlike the style this is NOT gated — a build
  // never waits on it, because there is always a safe default and the server
  // resolves an absent value to the same one.
  const [perMessageTier, setPerMessageTier] = useState<ContextTierValue | null>(null);
  const effectiveTier: ContextTierValue =
    perMessageTier ?? ((profile?.context_tier as ContextTierValue | undefined) ?? "standard");
  // Read through a ref inside the build callbacks so a depth change does not have
  // to appear in every dependency array (and cannot go stale there either).
  const tierRef = useRef<ContextTierValue>(effectiveTier);
  tierRef.current = effectiveTier;

  // Picking a depth PERSISTS it, rather than only travelling with this one build.
  //
  // Not a convenience — it is what makes the control work at all. The per-message
  // value rides in the job payload through job-dispatcher and job-worker, and
  // job-worker does not forward it yet. generate-direct reads profiles.context_tier
  // itself, so writing the choice here is the path that actually reaches the
  // engine. Once job-worker is deployed the payload carries it too and the two
  // agree; until then this is the one that counts.
  //
  // The write is deliberately NOT awaited before the build can start: the UI
  // updates immediately, and a failed save is surfaced rather than swallowed so
  // the preacher is never told a depth is set when the server does not know it.
  const handlePickTier = useCallback((tier: ContextTierValue) => {
    setPerMessageTier(tier);
    tierRef.current = tier;
    updateProfile.mutateAsync({ context_tier: tier }).catch(() => {
      toast.error("Could not save that depth — the server will use your previous setting.");
    });
  }, [updateProfile]);

  // Gate every build: run now if a style is resolved, else surface the picker
  // and defer the build until the preacher consciously chooses one.
  const requireStyle = useCallback((run: (style: string) => void) => {
    const eff = perSermonStyle ?? activeStyle ?? profile?.preaching_style ?? null;
    if (eff) { setActiveStyle(eff); run(eff); return; }
    pendingBuildRef.current = run;
    setStyleNeeded(true);
    toast.info("Pick a preaching style to continue.");
  }, [perSermonStyle, activeStyle, profile?.preaching_style]);

  const handlePickStyle = useCallback((style: string) => {
    setPerSermonStyle(style);
    // Always sync activeStyle — it's the value persisted into content.preaching_style
    // and the key the DB autosave watches. Without this, changing the picker on an
    // already-built/loaded sermon updated the display but never wrote (and didn't even
    // trigger an autosave), so the new choice silently dropped.
    setActiveStyle(style);
    setStyleNeeded(false);
    const pending = pendingBuildRef.current;
    pendingBuildRef.current = null;
    if (pending) pending(style);
  }, []);

  const handleSetDefaultStyle = useCallback(async () => {
    if (!effectiveStyle) return;
    try {
      await updateProfile.mutateAsync({ preaching_style: effectiveStyle });
      toast.success("Saved as your default style");
    } catch {
      toast.error("Could not save default style");
    }
  }, [effectiveStyle, updateProfile]);

  // Draft canvas state
  const [draftTitle, setDraftTitle] = useState("");
  const [draftSections, setDraftSections] = useState<DraftSection[]>(() => initSectionsFromSermon(null));
  const [anchorStatement, setAnchorStatement] = useState("");

  // Workspace view state
  const isMobile = useIsMobile();
  const [mobilePreachOpen, setMobilePreachOpen] = useState(false);
  const [currentStatus, setCurrentStatus] = useState("idea");
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [retoneProgressLabel, setRetoneProgressLabel] = useState<string | null>(null);
  const [showPreaching, setShowPreaching] = useState(false);
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>("manuscript");
  const [studyBanner, setStudyBanner] = useState<{ scripture: string } | null>(null);
  const [autoSavedFromStudy, setAutoSavedFromStudy] = useState(false);

  // Mobile bottom-nav intent handling
  const mobileNav = useMobileNav();

  // Animated progress during generation — ticks through Burden→Format on a timed loop
  const [animatedStep, setAnimatedStep] = useState(0);
  const [progressComplete, setProgressComplete] = useState(false);
  const [progressError, setProgressError] = useState(false);
  const progressTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const [showProgressOverlay, setShowProgressOverlay] = useState(false);

  // Typewriter + per-section highlight + programmatic coach prompt
  const [activeEditSectionId, setActiveEditSectionId] = useState<string | null>(null);
  const [pendingCoachPrompt, setPendingCoachPrompt] = useState<{ text: string; key: number } | null>(null);
  const typewriterAbortRef = useRef<{ cancelled: boolean } | null>(null);

  // Mirror the Preach overlay's edits back into the Builder's in-memory state.
  // The overlay calls this after every save, so the outline view, preach mode, and
  // a subsequent Save all reflect the latest content with no DB refetch and no
  // remount — the old sessionStorage return-handshake is gone entirely.
  const handleManuscriptPersistLocal = useCallback((data: { title: string; anchorStatement: string; sections: DraftSection[] }) => {
    setDraftTitle(data.title);
    setAnchorStatement(data.anchorStatement);
    setDraftSections(data.sections);
    setSermon(prev => {
      if (!prev) return prev;
      const merged: SermonContentWithManuscript = {
        ...(prev as SermonContentWithManuscript),
        title: data.title || prev.title,
        anchorStatement: data.anchorStatement ?? (prev as any).anchorStatement,
        manuscript: {
          title: data.title || prev.title || "",
          anchorStatement: data.anchorStatement ?? "",
          sections: data.sections || [],
          updated_at: new Date().toISOString(),
        },
      };
      return merged as GeneratedSermon;
    });
  }, [setSermon]);

  const workspace = useWorkspaceSession({
    sessionType: "sermon_builder",
    workspaceKey: "sermon_builder_current",
    debounceMs: 2000,
  });

  const hasVoiceProfile = !!voiceProfileData && voiceProfileData.overall_confidence > 15;
  const needsStarterTemplate = !isVoiceProfileLoading && !hasVoiceProfile && !selectedStarterTemplate;
  const isAutoBuilding = !!(fromStudy || fromNotes || studyBanner);

  // Sync sermon → draft canvas. CRITICAL: only seed sections from a fresh sermon
  // when we don't already have user-edited sections in flight. This prevents a
  // regenerate or auto-build from clobbering live manuscript edits.
  const lastSermonIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!sermon) return;
    const savedManuscript = (sermon as SermonContentWithManuscript).manuscript;
    const incomingId = (sermon as any).id || sermon.title || null;
    const isNewSermon = lastSermonIdRef.current !== incomingId;
    lastSermonIdRef.current = incomingId;

    setDraftTitle(prev => prev && !isNewSermon ? prev : (savedManuscript?.title || sermon.title || ""));
    setAnchorStatement(prev => prev && !isNewSermon ? prev : (savedManuscript?.anchorStatement || sermon.anchorStatement || ""));
    setDraftSections(prev => {
      // Always honor a saved manuscript snapshot if present.
      if (Array.isArray(savedManuscript?.sections) && savedManuscript.sections.length > 0) {
        return savedManuscript.sections;
      }
      // Otherwise: only re-seed from the raw sermon when this is a NEW sermon
      // (or the user hasn't typed anything yet). Live edits win.
      const userHasEdited = prev.some(s => (s.contentHtml || s.content || "").trim().length > 0);
      if (!isNewSermon && userHasEdited) return prev;
      return initSectionsFromSermon(sermon, prev);
    });
  }, [sermon]);

  // Restore session
  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current || workspace.isLoading || !workspace.isRestored || !workspace.session) return;
    if (fromStudy || fromNotes) return;
    restoredRef.current = true;
    const p = workspace.session.active_payload as Record<string, any>;
    if (p?.sermon) setSermon(p.sermon);
    if (p?.draftTitle) setDraftTitle(p.draftTitle);
    if (p?.draftSections) setDraftSections(p.draftSections);
    if (p?.anchorStatement) setAnchorStatement(p.anchorStatement);
    if ("activeSermonId" in (p || {})) { console.log("[DIAG] setActiveSermonId source=restore", { to: p.activeSermonId ?? null }); setActiveSermonId(p.activeSermonId ?? null); }
    // Restore the per-sermon style so a raw page reload shows (and keeps saving) the
    // style the sermon was built with — not just My-Sermons loads (handleLoadSermon).
    if (p?.activeStyle) setActiveStyle(p.activeStyle);
    if (p?.workspaceMode === "outline" || p?.workspaceMode === "manuscript") setWorkspaceMode(p.workspaceMode);
    if (typeof p?.currentStatus === "string") setCurrentStatus(p.currentStatus);
  }, [workspace.isLoading, workspace.isRestored, workspace.session, fromStudy, fromNotes]);

  // H3 — recover a recent in-flight / just-completed sermon job on mount, so a
  // reload doesn't strand a finished manuscript in sermon_results or lose an
  // in-flight build. Runs once, ONLY after the workspace restore has settled and
  // ONLY if it left the builder empty. It cannot fire while a generation started
  // in THIS session is being polled — isGenerating is true then, so this guard
  // fails — and recoverRecentJob additionally skips the job the current tab is
  // actively polling, so there is no double hydrate.
  const jobRecoveryRef = useRef(false);
  useEffect(() => {
    if (jobRecoveryRef.current) return;
    if (!user) return;
    // Gate on isSettled ("load finished"), NOT isRestored ("a row was found").
    // After a mid-run tab close there is no sermon_builder_current row, so
    // isRestored never flips true — gating on it blocked recovery forever in
    // exactly the empty-builder case recovery exists for.
    if (!workspace.isSettled) return; // wait for the workspace load to settle
    if (fromStudy || fromNotes) return; // auto-build flows own the builder
    if (isGenerating || sermon || activeSermonId) return; // builder not empty / already busy
    jobRecoveryRef.current = true;
    recoverRecentJob(user.id);
  }, [user, workspace.isSettled, fromStudy, fromNotes, isGenerating, sermon, activeSermonId, recoverRecentJob]);

  // [DIAG] temporary — log every activeSermonId transition (from → to). Pair with
  // the per-call "source=" logs to see which setter fired. Remove once the bug is found.
  useEffect(() => {
    console.log("[DIAG] SermonBuilder activeSermonId change", {
      from: prevActiveSermonIdRef.current === undefined ? "(init)" : prevActiveSermonIdRef.current,
      to: activeSermonId,
    });
    prevActiveSermonIdRef.current = activeSermonId;
  }, [activeSermonId]);

  // Auto-save — include draftSections so reorder/suppress persists
  useEffect(() => {
    if (!sermon || workspace.isLoading) return;
    workspace.saveSession({
      title: draftTitle || "Message Draft",
      active_payload: { sermon, draftTitle, draftSections, anchorStatement, activeSermonId, activeStyle, workspaceMode, currentStatus },
    });
  }, [sermon, draftTitle, draftSections, anchorStatement, activeSermonId, activeStyle, workspaceMode, currentStatus, workspace.isLoading]);

  // ── Silent DB autosave ──
  // When a sermon already exists in the DB (activeSermonId), debounce-write the
  // current manuscript snapshot so edits survive across navigation/reload without
  // requiring the user to click Save. Workspace_sessions still mirrors for instant
  // restore, but the DB row is the canonical truth.
  const dbAutosaveRef = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    if (!sermon || !activeSermonId || !user) return;
    if (dbAutosaveRef.current) clearTimeout(dbAutosaveRef.current);
    dbAutosaveRef.current = setTimeout(() => {
      const persisted = buildPersistedSermonContent();
      if (!persisted) return;
      silentUpdateSermon.mutateAsync({
        id: activeSermonId,
        title: draftTitle || sermon.title || "Untitled Message",
        // The style travels inside `content` (content.preaching_style — see
        // buildPersistedSermonContent), so it can't diverge from the content and
        // it sidesteps the stale PostgREST cache on the dedicated column.
        content: persisted as GeneratedSermon,
      })
        .then(() => { setSaveError(false); setLastSaved(new Date()); })
        .catch((e) => { setSaveError(true); console.error("[autosave] failed:", e); });
    }, 2500);
    return () => { if (dbAutosaveRef.current) clearTimeout(dbAutosaveRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftTitle, draftSections, anchorStatement, activeSermonId, activeStyle, user]);

  // ── Per-sermon preaching style storage (TEMPORARY routing) ──────────────────
  // The dedicated `sermons.preaching_style` column exists in Postgres but
  // PostgREST's schema cache hasn't picked it up, so writes referencing it fail
  // with PGRST204 ("Could not find the 'preaching_style' column ... in the schema
  // cache"). `content` (JSONB) is already in the cache, so we store the style at
  // `content.preaching_style` — it rides along with every content write, can't
  // diverge from the content, and is immune to the stale cache.
  //
  // FOLLOW-UP once the cache is reloaded (migration 20260620130000 / Lovable
  // support restart): backfill the column from content.preaching_style and route
  // writes back to the column. Reads (handleLoadSermon) already prefer
  // content.preaching_style, then fall back to the column.
  const buildPersistedSermonContent = useCallback((): SermonContentWithManuscript | null => {
    if (!sermon) return null;

    return {
      ...(sermon as SermonContentWithManuscript),
      title: draftTitle || sermon.title,
      anchorStatement,
      preaching_style: activeStyle ?? null,
      manuscript: {
        title: draftTitle || sermon.title || "",
        anchorStatement,
        sections: draftSections,
        updated_at: new Date().toISOString(),
      },
    };
  }, [sermon, draftTitle, anchorStatement, draftSections, activeStyle]);

  useEffect(() => {
    if (initialScripture) {
      // Could seed the coach with this scripture
    }
  }, [initialScripture]);

  // Study/notes handoff
  const studyTriggered = useRef(false);
  const notesTriggered = useRef(false);

  useEffect(() => {
    if (!fromStudy || isVoiceProfileLoading || isProfileLoading || studyTriggered.current) return;
    studyTriggered.current = true;

    const studyBurden = [
      fromStudy.big_picture_summary,
      fromStudy.governing_truth && `Governing Truth: ${fromStudy.governing_truth}`,
      fromStudy.deepest_tension && `Deepest Tension: ${fromStudy.deepest_tension}`,
      fromStudy.god_revealing && `What God Is Revealing: ${fromStudy.god_revealing}`,
    ].filter(Boolean).join("\n\n");

    requireStyle((style) => {
      generateSermon({
        topic: fromStudy.title || "",
        scripture: fromStudy.scripture || "",
        context: studyBurden,
        audience: "", tone: "", goal: "",
        useVoice: true,
        voiceProfile: voiceProfileData,
        starterTemplate: hasVoiceProfile ? undefined : selectedStarterTemplate?.profile,
        preachingStyle: style,
        contextTier: tierRef.current,
      }).catch(() => {});
    });

    window.history.replaceState({}, document.title);
  }, [fromStudy, isVoiceProfileLoading, isProfileLoading]);

  useEffect(() => {
    if (!fromNotes || isVoiceProfileLoading || isProfileLoading || notesTriggered.current) return;
    notesTriggered.current = true;

    requireStyle((style) => {
      generateSermon({
        topic: fromNotes.title || "",
        scripture: fromNotes.scripture_refs?.join(", ") || "",
        context: fromNotes.content || "",
        audience: "", tone: "", goal: "",
        useVoice: true,
        voiceProfile: voiceProfileData,
        starterTemplate: hasVoiceProfile ? undefined : selectedStarterTemplate?.profile,
        preachingStyle: style,
        contextTier: tierRef.current,
      }).catch(() => {});
    });

    window.history.replaceState({}, document.title);
  }, [fromNotes, isVoiceProfileLoading, isProfileLoading]);

  // ── Study-to-Message queue consumption ──
  const queueTriggered = useRef(false);
  useEffect(() => {
    if (queueTriggered.current || !user || isVoiceProfileLoading || isProfileLoading) return;
    if (fromStudy || fromNotes) return; // location state takes precedence
    queueTriggered.current = true;

    (async () => {
      try {
        const { data: rows, error } = await supabase
          .from("study_to_message_queue" as any)
          .select("id, study_payload")
          .eq("user_id", user.id)
          .eq("consumed", false)
          .order("created_at", { ascending: false })
          .limit(1);
        if (error || !rows || rows.length === 0) return;

        const row = rows[0] as any;
        const payload = row.study_payload || {};

        // Mark consumed immediately so refresh doesn't replay
        await supabase
          .from("study_to_message_queue" as any)
          .update({ consumed: true })
          .eq("id", row.id);

        const scriptureRefs = payload.scripture_refs || "";
        const directionsText = Array.isArray(payload.suggested_message_directions)
          ? payload.suggested_message_directions
              .map((d: any) =>
                typeof d === "string"
                  ? `- ${d}`
                  : `- ${d.direction || d.title || ""}${d.angle ? ` — ${d.angle}` : ""}${d.key_scripture ? ` (${d.key_scripture})` : ""}`
              )
              .join("\n")
          : (payload.suggested_message_directions || "");

        const burdenText = [
          `GOVERNING TRUTH: ${payload.governing_truth || ""}`,
          `DEEPEST TENSION: ${payload.deepest_tension || ""}`,
          `WHAT GOD IS REVEALING: ${payload.what_god_reveals || ""}`,
          `WHAT SHALLOW READINGS MISS: ${payload.what_shallow_readings_miss || ""}`,
          `FORMATION PURPOSE: ${payload.formation_purpose || ""}`,
          `SUGGESTED DIRECTIONS:\n${directionsText}`,
        ].join("\n\n");

        setStudyBanner({ scripture: scriptureRefs });
        if (payload.title) setDraftTitle(payload.title);

        // Auto-trigger generation with study context (gated on preaching style)
        requireStyle((style) => { void (async () => {
          try {
            await simpleGenerate({
              scripture: scriptureRefs,
              topic: burdenText,
              userId: user.id,
              preachingStyle: style,
              contextTier: tierRef.current,
              studyContext: {
                governing_truth: payload.governing_truth,
                deepest_tension: payload.deepest_tension,
                what_god_reveals: payload.what_god_reveals,
                what_shallow_readings_miss: payload.what_shallow_readings_miss,
                formation_purpose: payload.formation_purpose,
                suggested_message_directions: payload.suggested_message_directions,
              },
            });

            // Auto-save once after generation populates
            if (!autoSavedFromStudy) {
              setAutoSavedFromStudy(true);
              try {
                const result = await saveSermon.mutateAsync({
                  title: payload.title || "Message from Study",
                  topic: payload.title || "",
                  scripture: scriptureRefs,
                  // Style stored inside content (JSONB), not the cache-blocked column.
                  content: { ...((sermon || {}) as any), preaching_style: style } as GeneratedSermon,
                  useVoice: true,
                });
                console.log("[DIAG] setActiveSermonId source=study-autosave", { to: (result as any)?.id || null });
                setActiveSermonId((result as any)?.id || null);
                toast.success("Message saved to My Sermons");
              } catch {}
            }
          } catch {}
        })(); });
      } catch {}
    })();
  }, [user, isVoiceProfileLoading, fromStudy, fromNotes]);


  // ── Animated progress bar during generation ──
  const clearProgressTimers = useCallback(() => {
    progressTimersRef.current.forEach(clearTimeout);
    progressTimersRef.current = [];
  }, []);

  useEffect(() => {
    if (isGenerating) {
      setShowProgressOverlay(true);
      setProgressComplete(false);
      setProgressError(false);
      setAnimatedStep(0);
      clearProgressTimers();
      PROGRESS_TIMINGS_MS.forEach((ms, idx) => {
        if (idx === 0) return;
        const t = setTimeout(() => {
          setAnimatedStep((prev) => Math.max(prev, idx));
        }, ms);
        progressTimersRef.current.push(t);
      });
      const parkTimer = setTimeout(() => {
        setAnimatedStep(PROGRESS_LABELS.length - 1);
      }, PROGRESS_TIMINGS_MS[PROGRESS_TIMINGS_MS.length - 1] + 2000);
      progressTimersRef.current.push(parkTimer);
    } else {
      clearProgressTimers();
      if (showProgressOverlay) {
        setAnimatedStep(PROGRESS_LABELS.length - 1);
        setProgressComplete(true);
        const hide = setTimeout(() => {
          setShowProgressOverlay(false);
          setProgressComplete(false);
        }, 900);
        progressTimersRef.current.push(hide);
      }
    }
    return () => clearProgressTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGenerating]);

  // ── Typewriter reveal: when a fresh sermon arrives, animate each section's
  //    content into the draft cards. Uses requestAnimationFrame (not setTimeout)
  //    so background-tab throttling can't strand half-written content. If the
  //    tab is hidden when the sermon lands we skip the animation entirely and
  //    paint full content, and a "Skip" control lets the user bypass it on demand. ──
  const sermonIdForTypewriterRef = useRef<string | null>(null);
  const [isTypewriting, setIsTypewriting] = useState(false);
  const skipTypewriterRef = useRef<() => void>(() => {});
  useEffect(() => {
    if (!sermon) return;
    if (isGenerating) return;
    const id = (sermon as any).id || sermon.title || sermon.fullText?.slice(0, 40) || null;
    if (!id || sermonIdForTypewriterRef.current === id) return;
    sermonIdForTypewriterRef.current = id;

    const parsed = parseSermonIntoSections(sermon.fullText || "");
    const hasParsedSections = parsed.sections.length > 0;

    const targets: Array<{ draftId: string; content: string }> = [];
    if (hasParsedSections) {
      for (const ps of parsed.sections) {
        const draftId = PARSED_TO_DRAFT_ID[ps.id];
        if (!draftId) continue;
        if (!ps.content.trim()) continue;
        targets.push({ draftId, content: ps.content });
      }
    } else {
      const revelationContent = [
        sermon.revelation1 && `**${sermon.revelation1.heading}**\n${sermon.revelation1.content}`,
        sermon.revelation2 && `**${sermon.revelation2.heading}**\n${sermon.revelation2.content}`,
        sermon.revelation3 && `**${sermon.revelation3.heading}**\n${sermon.revelation3.content}`,
      ].filter(Boolean).join("\n\n");
      const slots: Array<[string, string]> = [
        ["opening", sermon.openingConnection || ""],
        ["context", sermon.context || ""],
        ["tension", sermon.tension || ""],
        ["revelation", revelationContent],
        ["application", sermon.application || ""],
        ["propheticBuild", sermon.propheticBuild || ""],
        ["altarCall", sermon.altarCall || ""],
      ];
      for (const [draftId, content] of slots) {
        if (content && content.trim()) targets.push({ draftId, content });
      }
    }

    if (targets.length === 0) return;

    const token = { cancelled: false };
    if (typewriterAbortRef.current) typewriterAbortRef.current.cancelled = true;
    typewriterAbortRef.current = token;

    // Helper: paint every target section with its full final content at once.
    const paintAll = () => {
      setDraftSections((prev) =>
        prev.map((s) => {
          const tgt = targets.find((t) => t.draftId === s.id);
          if (!tgt) return s;
          return { ...s, content: tgt.content, contentHtml: "", visible: true, suppressed: false };
        })
      );
    };

    // FIX 1 — If the tab is hidden when the sermon arrives, skip animation
    // entirely and render all content immediately. Background-tab rAF would
    // pause forever otherwise, leaving the panel blank.
    if (typeof document !== "undefined" && document.hidden) {
      paintAll();
      setIsTypewriting(false);
      return () => {
        token.cancelled = true;
      };
    }

    // Reset target sections to empty before starting the animation.
    setDraftSections((prev) =>
      prev.map((s) =>
        targets.some((t) => t.draftId === s.id)
          ? { ...s, content: "", contentHtml: "", visible: true, suppressed: false }
          : s
      )
    );

    setIsTypewriting(true);

    // FIX 3 — Expose a skip handler so the manuscript-panel button can
    // short-circuit the animation and reveal everything immediately.
    skipTypewriterRef.current = () => {
      token.cancelled = true;
      paintAll();
      setIsTypewriting(false);
    };

    // FIX 2 — Drive the animation with requestAnimationFrame instead of
    // setTimeout. rAF auto-pauses in background tabs and resumes on focus,
    // so we never end up with stranded chunks held back by setTimeout
    // throttling. Each frame we advance written length proportional to
    // elapsed time at ~180 chars/sec (≈ 6 chars/frame at 30fps).
    const CHARS_PER_MS = 0.18; // ~180 cps — fast but still feels alive

    const run = () => {
      let sectionIdx = 0;
      let written = 0;
      let lastTs = performance.now();

      const step = (now: number) => {
        if (token.cancelled) return;
        // FIX 1 (continued) — If the tab gets hidden mid-animation, jump to
        // the end so content is fully present when the user returns.
        if (document.hidden) {
          paintAll();
          setIsTypewriting(false);
          return;
        }

        const dt = now - lastTs;
        lastTs = now;
        const advance = Math.max(1, Math.round(dt * CHARS_PER_MS));

        const tgt = targets[sectionIdx];
        if (!tgt) {
          setIsTypewriting(false);
          return;
        }

        written = Math.min(tgt.content.length, written + advance);
        const snapshot = tgt.content.slice(0, written);
        setDraftSections((prev) =>
          prev.map((s) =>
            s.id === tgt.draftId
              ? { ...s, content: snapshot, contentHtml: "", visible: true, suppressed: false }
              : s
          )
        );

        // Auto-scroll only when the user is already near the bottom,
        // otherwise we'd fight their scroll.
        const scroller = document.querySelector<HTMLElement>("[data-manuscript-scroller]");
        if (scroller) {
          const distanceFromBottom =
            scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
          if (distanceFromBottom < 120) {
            scroller.scrollTop = scroller.scrollHeight;
          }
        }

        if (written >= tgt.content.length) {
          sectionIdx += 1;
          written = 0;
          if (sectionIdx >= targets.length) {
            setIsTypewriting(false);
            return;
          }
        }

        requestAnimationFrame(step);
      };

      requestAnimationFrame(step);
    };
    run();

    // Listen for visibility changes during animation: if the tab becomes
    // visible again and we're still typing, just paint the rest immediately.
    const onVisibility = () => {
      if (!document.hidden && !token.cancelled) {
        paintAll();
        token.cancelled = true;
        setIsTypewriting(false);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      token.cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      setIsTypewriting(false);
    };
  }, [sermon, isGenerating]);

  const handleSkipTypewriter = useCallback(() => {
    skipTypewriterRef.current?.();
  }, []);

  // ── Edit with Assistant: triggered from a section card's pencil button ──
  const handleAskAssistant = useCallback((sectionId: string) => {
    const label = draftSections.find((s) => s.id === sectionId)?.label || "section";
    setActiveEditSectionId(sectionId);
    setPendingCoachPrompt({
      text: `I'm ready to refine your ${label} section. What would you like to change? You can ask me to deepen it, rewrite it, make it stronger, add more scripture, adjust the tone, or anything else.`,
      key: Date.now(),
    });
  }, [draftSections]);

  // Clear the active-edit highlight once the assistant has returned a replacement.
  const lastSectionSignatureRef = useRef<string>("");
  useEffect(() => {
    if (!activeEditSectionId) return;
    const s = draftSections.find((x) => x.id === activeEditSectionId);
    if (!s) return;
    const sig = `${s.id}:${(s.contentHtml || s.content || "").length}`;
    if (lastSectionSignatureRef.current && lastSectionSignatureRef.current !== sig) {
      setActiveEditSectionId(null);
      lastSectionSignatureRef.current = "";
    } else if (!lastSectionSignatureRef.current) {
      lastSectionSignatureRef.current = sig;
    }
  }, [draftSections, activeEditSectionId]);

  // ── Handlers ──

  const handleInitialBuild = useCallback(async (prompt: string) => {
    if (!canGenerate()) {
      toast.error("You've reached your generation limit for this period.");
      return;
    }
    requireStyle((style) => {
      generateSermon({
        // Bug A fix: the chat box is one free-text burden. Send it once via
        // context; topic stays empty (no short label to split from raw chat).
        // generateSermon joins [topic, context], so feeding prompt into both
        // produced the "<prompt>\n\n<prompt>" duplication.
        topic: "",
        scripture: "",
        context: prompt,
        audience: "", tone: "", goal: "",
        useVoice: true,
        voiceProfile: voiceProfileData,
        starterTemplate: hasVoiceProfile ? undefined : selectedStarterTemplate?.profile,
        preachingStyle: style,
        contextTier: tierRef.current,
      }).catch(() => {});
    });
  }, [voiceProfileData, hasVoiceProfile, selectedStarterTemplate, canGenerate, generateSermon, requireStyle]);

  // REPLACE the section content (matches the user-facing toast "Section replaced in draft").
  // Wipe contentHtml so the rich editor re-seeds from the new plain content cleanly.
  const handleSendToSection = useCallback((sectionId: string, content: string) => {
    setDraftSections(prev =>
      prev.map(s => s.id === sectionId
        ? { ...s, content, contentHtml: "", visible: true, suppressed: false }
        : s
      )
    );
  }, []);

  // ── Message Assistant undo (Change 6) ──
  // In-memory bounded stack of pre-edit draftSections snapshots. The assistant now
  // applies edits without a confirm gate, so undo restores the previous state. One
  // snapshot per turn (with the turn's edit count) so a single undo reverts the
  // whole turn and CoachPanel can trim exactly that many edit records. Not
  // persisted — session-scoped, matching the ephemeral nature of "undo that".
  const UNDO_HISTORY_LIMIT = 10;
  const [sectionsHistory, setSectionsHistory] = useState<Array<{ sections: DraftSection[]; editCount: number }>>([]);
  const draftSectionsRef = useRef(draftSections);
  const sectionsHistoryRef = useRef(sectionsHistory);
  useEffect(() => { draftSectionsRef.current = draftSections; }, [draftSections]);
  useEffect(() => { sectionsHistoryRef.current = sectionsHistory; }, [sectionsHistory]);

  const handleSnapshotForUndo = useCallback((editCount: number) => {
    const snapshot = draftSectionsRef.current.map(s => ({ ...s }));
    setSectionsHistory(prev => [...prev, { sections: snapshot, editCount }].slice(-UNDO_HISTORY_LIMIT));
  }, []);

  const handleApplyEdit = useCallback((sectionId: string, newContent: string) => {
    // Precise edit from sermon-chat: newContent is the full revised section with
    // everything outside the edited region byte-identical. Reuse the replace path.
    handleSendToSection(sectionId, newContent);
  }, [handleSendToSection]);

  const handleUndoEdit = useCallback((): number => {
    const hist = sectionsHistoryRef.current;
    if (hist.length === 0) return 0;
    const last = hist[hist.length - 1];
    setDraftSections(last.sections);
    setSectionsHistory(hist.slice(0, -1));
    return last.editCount;
  }, []);
  const canUndoEdit = sectionsHistory.length > 0;

  const handleRegenerateSection = useCallback(async (section: string, corrections: string[]) => {
    if (!sermon) return;
    setIsRegenerating(true);
    try {
      const target = draftSections.find(s => s.id === section) || draftSections.find(s => s.label.toLowerCase() === section.toLowerCase());
      if (!target || !user) return;
      const refined = await simpleGenerate({
        scripture: sermon.scriptureText || initialScripture || "",
        topic: corrections.join("\n") || `Refine the ${target.label} section`,
        userId: user.id,
        mode: "refine",
        currentSection: target.content || "",
      }) as unknown as string;
      handleSendToSection(target.id, refined);
      toast.success(`${section} rebuilt with your coaching`);
    } catch (e: any) {
      toast.error(displayError(e, "Failed to rebuild section"));
    } finally {
      setIsRegenerating(false);
    }
  }, [sermon, user, draftSections, simpleGenerate, initialScripture, handleSendToSection]);

  const handleRequestSectionRefine = useCallback(async (
    sectionId: string,
    instruction: string,
    editType?: "retone" | "add" | "weave",
    textToWeave?: string,
  ) => {
    if (!sermon || !user) {
      toast.error("Sign in and start a message before refining sections.");
      return;
    }
    const section = draftSections.find(s => s.id === sectionId);
    if (!section) {
      toast.error(`That section isn't in this draft yet.`);
      return;
    }
    setIsRegenerating(true);
    try {
      const refined = await simpleGenerate({
        scripture: sermon.scriptureText || initialScripture || "",
        topic: instruction,
        userId: user.id,
        mode: "refine",
        currentSection: section.content || "",
        editType: editType ?? "retone",
        textToWeave,
      }) as unknown as string;
      const cleanRefined = (refined || "").trim();
      if (!cleanRefined) {
        toast.error("Refinement returned no content. Try rephrasing your request.");
        return;
      }
      handleSendToSection(sectionId, cleanRefined);
      toast.success(`${section.label} updated`, { description: "Section replaced in draft" });
    } catch (e: any) {
      toast.error(displayError(e, "Failed to refine section"));
    } finally {
      setIsRegenerating(false);
    }
  }, [sermon, user, draftSections, simpleGenerate, initialScripture, handleSendToSection]);

  const handleRetoneWholeMessage = useCallback(async (instruction: string) => {
    if (!sermon || !user) {
      toast.error("Sign in and load a message before re-toning.");
      return;
    }
    const populated = draftSections.filter(s => s.content?.trim());
    if (!populated.length) {
      toast.error("No sections to re-tone yet.");
      return;
    }
    setIsRegenerating(true);
    try {
      for (let i = 0; i < populated.length; i++) {
        const section = populated[i];
        setRetoneProgressLabel(`Re-toning ${section.label} — ${i + 1} of ${populated.length}`);
        const refined = await simpleGenerate({
          scripture: sermon.scriptureText || initialScripture || "",
          topic: instruction,
          userId: user.id,
          mode: "refine",
          editType: "retone",
          currentSection: section.content,
        }) as unknown as string;
        const clean = (refined || "").trim();
        if (clean) handleSendToSection(section.id, clean);
      }
      toast.success("Message re-toned", { description: `All ${populated.length} sections updated` });
    } catch (e: any) {
      toast.error(displayError(e, "Failed to re-tone message"));
    } finally {
      setIsRegenerating(false);
      setRetoneProgressLabel(null);
    }
  }, [sermon, user, draftSections, simpleGenerate, initialScripture, handleSendToSection]);

  const handleRegenerateSermon = useCallback(async (corrections: string[]) => {
    if (!sermon) return;
    try {
      await simpleGenerate({
        scripture: sermon.scriptureText || initialScripture || "",
        topic: corrections.join("\n") || sermon.title || draftTitle,
        userId: user?.id || "",
      });
      toast.success("Message rebuilt with your coaching");
    } catch (e: any) {
      toast.error(displayError(e, "Failed to rebuild"));
    }
  }, [sermon, simpleGenerate, initialScripture, user, draftTitle]);

  // Convert-to-draft also REPLACES (wipes prior content for each mapped section).
  const handleConvertToDraft = useCallback((sectionMap: Partial<Record<string, string>>) => {
    setDraftSections(prev =>
      prev.map(s => {
        const newContent = sectionMap[s.id];
        if (!newContent) return s;
        return { ...s, content: newContent, contentHtml: "", visible: true, suppressed: false };
      })
    );
  }, []);

  const handleSave = async () => {
    if (!user) { toast.error("Please sign in to save"); return; }
    if (!sermon) return;
    const persistedContent = buildPersistedSermonContent();
    if (!persistedContent) return;
    setIsSaving(true);
    try {
      if (activeSermonId) {
        await updateSermon.mutateAsync({
          id: activeSermonId,
          title: draftTitle || sermon.title || "Untitled Message",
          // preaching_style is inside content (persistedContent), not a column field.
          content: persistedContent as GeneratedSermon,
          status: currentStatus,
        });
      } else {
        const result = await saveSermon.mutateAsync({
          title: draftTitle || sermon.title || "Untitled Message",
          topic: sermon.title || draftTitle,
          scripture: sermon.scriptureText,
          // preaching_style is inside content (persistedContent), not a column field.
          content: persistedContent as GeneratedSermon,
          useVoice: true,
        });
        console.log("[DIAG] setActiveSermonId source=handleSave", { to: (result as any)?.id || null });
        setActiveSermonId((result as any)?.id || null);
      }
      setSermon(persistedContent as GeneratedSermon);
      setSaveError(false);
      setLastSaved(new Date());
    } catch {
      // The mutation already surfaced a toast; also flip the persistent indicator
      // so a failed save can never look like a success.
      setSaveError(true);
    } finally {
      setIsSaving(false);
    }
  };

  const handleBack = () => {
    setSermon(null);
    setDraftTitle("");
    setDraftSections(initSectionsFromSermon(null));
    setAnchorStatement("");
    console.log("[DIAG] setActiveSermonId source=handleBack(new)", { to: null });
    setActiveSermonId(null);
    // Reset per-sermon style so a new message fresh-prompts via the gate instead of
    // inheriting the previous sermon's pick. A profile default, if set, still resolves
    // automatically — only the per-sermon override and any pending gate are cleared.
    setPerSermonStyle(null);
    setActiveStyle(null);
    setStyleNeeded(false);
    pendingBuildRef.current = null;
    setWorkspaceMode("manuscript");
    setCurrentStatus("idea");
    setLastSaved(null);
    setSectionsHistory([]); // drop the assistant undo stack for the new message
    workspace.clearSession();
  };

  // React to mobile bottom-nav intents (preach / new sermon)
  useEffect(() => {
    if (!mobileNav.intent) return;
    if (mobileNav.intent === "msg-tab:preach") {
      if (sermon) {
        if (isMobile) setMobilePreachOpen(true);
        else setShowPreaching(true);
      } else {
        toast.info("Build or load a sermon first");
      }
      mobileNav.clearIntent();
    } else if (mobileNav.intent === "msg-new-sermon") {
      handleBack();
      setSearchParams({});
      mobileNav.clearIntent();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobileNav.intent]);

  const handleLoadSermon = (row: SermonRow) => {
    const content = row.content as SermonContentWithManuscript;
    const savedManuscript = content?.manuscript;
    setSermon(content as GeneratedSermon);
    console.log("[DIAG] setActiveSermonId source=loadSermon", { to: row.id });
    setActiveSermonId(row.id);
    // Style now lives in content.preaching_style (JSONB); fall back to the column
    // for any sermon backfilled after the cache is fixed. See buildPersistedSermonContent.
    setActiveStyle((content as any)?.preaching_style ?? row.preaching_style ?? null);
    setDraftTitle(savedManuscript?.title || content?.title || row.topic || "");
    setAnchorStatement(savedManuscript?.anchorStatement || content?.anchorStatement || "");
    setDraftSections(
      Array.isArray(savedManuscript?.sections) && savedManuscript.sections.length > 0
        ? savedManuscript.sections
        : initSectionsFromSermon(content as GeneratedSermon)
    );
    setWorkspaceMode("manuscript");
    setCurrentStatus(row.status || "idea");
    setLastSaved(new Date(row.updated_at));
    setSectionsHistory([]); // undo stack is per-sermon
    setSearchParams({});
  };

  // ── Subviews ──

  if (view === "drafts") {
    return (
      <div className="max-w-[1100px] mx-auto space-y-8 animate-fade-in">
        <h1 className="text-3xl md:text-4xl font-bold text-foreground tracking-tight">My Sermons</h1>
        <MySermonsView onLoadSermon={handleLoadSermon} />
      </div>
    );
  }

  // Legacy fullscreen preach mode kept for backward compat
  if (showPreaching && sermon) {
    return (
      <PreachingMode
        sermon={sermon}
        onClose={() => setShowPreaching(false)}
        draftSections={draftSections}
        title={draftTitle}
        anchorStatement={anchorStatement}
      />
    );
  }

  // ── MOBILE LAYOUT ──
  if (isMobile) {
    const handleMobileGenerate = async (burdenText: string, scripture: string) => {
      if (!canGenerate()) {
        toast.error("You've reached your generation limit for this period.");
        return;
      }
      requireStyle((style) => {
        generateSermon({
          // Bug A fix (same as handleInitialBuild): send the burden once via
          // context; topic stays empty to avoid the topic/context duplication.
          topic: "",
          scripture: scripture || "",
          context: burdenText,
          audience: "",
          tone: "",
          goal: "",
          useVoice: true,
          voiceProfile: voiceProfileData,
          starterTemplate: hasVoiceProfile ? undefined : selectedStarterTemplate?.profile,
          preachingStyle: style,
          contextTier: tierRef.current,
        }).catch(() => {});
      });
    };

    const handleMobileDelete = async () => {
      if (!activeSermonId) {
        handleBack();
        return;
      }
      try {
        await deleteSermon.mutateAsync(activeSermonId);
        toast.success("Message deleted");
        handleBack();
      } catch {
        toast.error("Failed to delete");
      }
    };

    const handleMobileSectionContentChange = (sectionId: string, content: string) => {
      setDraftSections((prev) =>
        prev.map((s) =>
          s.id === sectionId
            ? { ...s, content, contentHtml: "", visible: true, suppressed: false }
            : s
        )
      );
    };

    return (
      <>
        <MobileSermonBuilder
          sermon={sermon}
          activeSermonId={activeSermonId}
          draftTitle={draftTitle}
          draftSections={draftSections}
          anchorStatement={anchorStatement}
          currentStatus={currentStatus}
          setCurrentStatus={setCurrentStatus}
          isGenerating={isGenerating}
          generationPhase={generationPhase}
          animatedStep={animatedStep}
          progressComplete={progressComplete}
          progressError={progressError}
          showProgressOverlay={showProgressOverlay}
          isSaving={isSaving}
          lastSaved={lastSaved}
          saveError={saveError}
          sermons={sermons}
          onLoadSermon={handleLoadSermon}
          onBack={handleBack}
          onGenerate={handleMobileGenerate}
          onSave={handleSave}
          onDelete={handleMobileDelete}
          onOpenPreach={() => setMobilePreachOpen(true)}
          onSectionContentChange={handleMobileSectionContentChange}
          onRegenerateSection={handleRegenerateSection}
          onRegenerateSermon={handleRegenerateSermon}
          onSendToSection={handleSendToSection}
          onConvertToDraft={handleConvertToDraft}
          onApplyEdit={handleApplyEdit}
          onSnapshotForUndo={handleSnapshotForUndo}
          onUndo={handleUndoEdit}
          canUndo={canUndoEdit}
          onInitialBuild={handleInitialBuild}
          isRegenerating={isRegenerating}
          regenProgressLabel={retoneProgressLabel}
          pendingCoachPrompt={pendingCoachPrompt}
          styleSlot={
            // Two controls in one slot — the mobile layout gives styleSlot a single
            // child, so they are wrapped rather than passed as siblings.
            <div className="flex flex-wrap items-center gap-2 min-w-0">
            <StylePicker
              value={effectiveStyle}
              onChange={handlePickStyle}
              needed={styleNeeded}
              onSetDefault={handleSetDefaultStyle}
              isDefault={!!effectiveStyle && effectiveStyle === profile?.preaching_style}
            />
            <DepthPicker
              value={effectiveTier}
              onChange={handlePickTier}
            />
            </div>
          }
        />
        {mobilePreachOpen && sermon && (
          <MobilePreachMode
            title={draftTitle || sermon.title || "Message"}
            sections={draftSections}
            onClose={() => setMobilePreachOpen(false)}
          />
        )}
      </>
    );
  }

  // ── MAIN WORKSPACE ──

  return (
    <div className="mos-sermon-workspace h-full min-h-0 flex flex-col animate-fade-in">
      {/* Top bar */}
      {/* Desktop header (mobile has its own layout, returned earlier). Kept on ONE
          row at all desktop widths: no wrap, and the only elastic element — the
          style picker — truncates rather than widening the row. */}
      <div className="mos-workspace-toolbar flex flex-nowrap items-center justify-between gap-2 px-1 pb-5 shrink-0">
        <div className="flex items-end gap-3 min-w-0">
          {/* The page title lived here as well as in the breadcrumb above it, so
              "Message Builder" was on screen twice. The breadcrumb keeps it. */}
          {sermon && (
            <Button onClick={handleBack} className="gap-1.5 shrink-0">
              <Plus className="h-4 w-4" /> New message
            </Button>
          )}
          {/* Both pickers used to be bare dropdowns with no label, so the only
              way to learn what "Revelatory" or "Quick" governed was to open them. */}
          <div className="flex flex-col gap-1 min-w-0">
            <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground px-1">Message type</label>
            <StylePicker
              value={effectiveStyle}
              onChange={handlePickStyle}
              needed={styleNeeded}
              onSetDefault={handleSetDefaultStyle}
              isDefault={!!effectiveStyle && effectiveStyle === profile?.preaching_style}
            />
          </div>
          <div className="flex flex-col gap-1 shrink-0">
            <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground px-1">Voice reference</label>
            <DepthPicker
              value={effectiveTier}
              onChange={handlePickTier}
            />
          </div>
        </div>
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          {/* Getting Started is a discoverability aid, not a working control, so it
              degrades first as the row narrows: labeled at ≥xl, icon-only from lg–xl,
              hidden entirely below lg (returns at lg+ where there is room). */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/sermons/getting-started")}
            className="hidden lg:inline-flex gap-1.5 text-xs text-muted-foreground hover:text-accent shrink-0"
            title="Getting Started guide"
          >
            <Compass className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Getting Started</span>
          </Button>
          {sermon && (
            <>
              <WorkspaceModeSwitcher mode={workspaceMode} onChange={async (m) => {
                if (m === "preach") {
                  // Bug 1b — Ensure the sermon has a DB row BEFORE opening Preach.
                  // A freshly generated, never-saved sermon has activeSermonId === null;
                  // without an id the Preach editor can only write to sessionStorage and
                  // its edits are lost on reload while the header still says "Saved".
                  // Create the row first (reusing the Builder's own insert path), adopt
                  // the new id, and only then navigate — so every Preach save persists.
                  let sermonIdForPreach = activeSermonId;
                  if (!sermonIdForPreach) {
                    if (!user) { toast.error("Please sign in to open the Preach editor"); return; }
                    if (!sermon) return;
                    const persistedContent = buildPersistedSermonContent();
                    if (!persistedContent) return;
                    try {
                      const result = await saveSermon.mutateAsync({
                        title: draftTitle || sermon.title || "Untitled Message",
                        topic: sermon.title || draftTitle,
                        scripture: sermon.scriptureText,
                        content: persistedContent as GeneratedSermon,
                        useVoice: true,
                      });
                      sermonIdForPreach = (result as any)?.id || null;
                      if (!sermonIdForPreach) throw new Error("No sermon id returned from insert");
                      console.log("[DIAG] setActiveSermonId source=preach-preopen-save", { to: sermonIdForPreach });
                      setActiveSermonId(sermonIdForPreach);
                      setSermon(persistedContent as GeneratedSermon);
                    } catch (e) {
                      // Do NOT open the editor in a broken (id-less) state — surface it.
                      console.error("[Preach] pre-open save failed:", e);
                      toast.error("Couldn't open the Preach editor — saving the message failed. Please try again.");
                      return;
                    }
                  }
                  // Open Preach as an in-place overlay — no navigation, no unmount.
                  setPreachOverlayOpen(true);
                } else {
                  // Outline and Manuscript stay in split view
                  setWorkspaceMode(m);
                }
              }} />
              {saveError ? (
                <span className="text-[10px] text-destructive shrink-0">Couldn't save — your changes may not be stored</span>
              ) : lastSaved ? (
                <span className="hidden lg:inline text-[10px] text-muted-foreground shrink-0">Saved {lastSaved.toLocaleTimeString()}</span>
              ) : null}
              <Button size="sm" onClick={handleSave} disabled={isSaving} className="bg-accent text-accent-foreground hover:bg-accent/90 text-xs gap-1.5 shrink-0">
                {isSaving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                {activeSermonId ? "Update" : "Save"}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Study handoff banner */}
      {studyBanner && (
        <div className="flex items-center justify-between gap-3 px-4 py-2 border-b border-accent/30 bg-accent/10 text-accent shrink-0">
          <p className="text-xs font-medium">
            📖 Pre-loaded from your study of <span className="font-semibold">{studyBanner.scripture || "scripture"}</span>
          </p>
          <button
            onClick={() => setStudyBanner(null)}
            className="text-accent/70 hover:text-accent text-xs font-bold px-2"
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      )}

      {/* Starter template for new users */}
      {needsStarterTemplate && !isAutoBuilding && !sermon && (
        <div className="p-4 border-b border-border/20">
          <StarterTemplateSelector
            onSelect={(template) => {
              setSelectedStarterTemplate(template);
              toast.success(`Style set: ${template.label}`);
            }}
            onSkip={() => navigate("/knowledge-base")}
          />
        </div>
      )}

      {/* Generation progress overlay — animates through Burden→Format */}
      {showProgressOverlay && (
        <div className="absolute inset-0 z-20 bg-background/80 backdrop-blur-sm flex items-center justify-center animate-fade-in">
          <div className="rounded-2xl border border-border/20 bg-card/90 p-8 max-w-sm w-full text-center space-y-4">
            <div className="relative w-14 h-14 mx-auto">
              <div className={cn("absolute inset-0 rounded-full", progressError ? "bg-destructive/15" : "bg-accent/15", !progressComplete && !progressError && "animate-pulse")} />
              <div className={cn("absolute inset-3 rounded-full flex items-center justify-center", progressError ? "bg-destructive/10" : "bg-accent/10")}>
                {progressError ? (
                  <AlertTriangle className="h-6 w-6 text-destructive" />
                ) : progressComplete ? (
                  <Check className="h-6 w-6 text-accent" />
                ) : (
                  <ScrollText className="h-6 w-6 text-accent" />
                )}
              </div>
            </div>
            <p className="text-sm font-semibold text-foreground">
              {progressError ? "Generation failed" : progressComplete ? "Message ready" : "Building your message..."}
            </p>
            <p className="text-xs text-muted-foreground">
              {progressError
                ? "Please try again"
                : progressComplete
                ? "Finishing up"
                : generationPhase || PROGRESS_LABELS[animatedStep] || "Starting"}
            </p>
            <SermonProgress
              currentStep={animatedStep}
              labels={PROGRESS_LABELS}
              complete={progressComplete}
              error={progressError}
            />
          </div>
        </div>
      )}

      {/* ═══ SPLIT-SCREEN WORKSPACE ═══ */}
      <MobileAwareWorkspace
        renderCoach={() => (
          <CoachPanel
            sermon={sermon ?? null}
            sermonId={activeSermonId}
            onRegenerateSection={sermon ? handleRegenerateSection : undefined}
            onRegenerateSermon={sermon ? handleRegenerateSermon : undefined}
            isRegenerating={isRegenerating}
            regenProgressLabel={retoneProgressLabel}
            onSendToSection={handleSendToSection}
            draftSections={draftSections}
            onInitialBuild={handleInitialBuild}
            isGenerating={isGenerating}
            onConvertToDraft={handleConvertToDraft}
            onApplyEdit={handleApplyEdit}
            onSnapshotForUndo={handleSnapshotForUndo}
            onUndo={handleUndoEdit}
            canUndo={canUndoEdit}
            pendingAutoPrompt={pendingCoachPrompt}
          />
        )}
        draftPanel={
          workspaceMode === "outline" ? (
            <OutlineMode
              title={draftTitle}
              anchorStatement={anchorStatement}
              sections={draftSections}
              onSectionsChange={setDraftSections}
            />
          ) : (
            <div className="relative h-full">
              {isTypewriting && draftSections.every((s) => !s.content?.trim()) && (
                <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
                  <p className="text-sm text-muted-foreground animate-pulse">Preparing your message…</p>
                </div>
              )}
              {isTypewriting && (
                <button
                  type="button"
                  onClick={handleSkipTypewriter}
                  className="absolute top-3 right-3 z-30 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-card/90 hover:bg-card text-foreground border border-border/40 shadow-sm backdrop-blur-sm transition-colors"
                  aria-label="Skip typewriter animation and show all content"
                >
                  Skip animation
                </button>
              )}
              <DraftCanvas
                sermon={sermon ?? null}
                title={draftTitle}
                onTitleChange={setDraftTitle}
                sections={draftSections}
                onSectionsChange={setDraftSections}
                anchorStatement={anchorStatement}
                onAnchorChange={setAnchorStatement}
                onAskAssistant={handleAskAssistant}
                activeEditSectionId={activeEditSectionId}
              />
            </div>
          )
        }
      />

      {/* ═══ PREACH — in-place overlay (keeps Builder + CoachPanel mounted) ═══ */}
      {preachOverlayOpen && sermon && (
        <ManuscriptEditor
          sermonId={activeSermonId}
          initialTitle={draftTitle}
          initialAnchorStatement={anchorStatement}
          initialSections={draftSections}
          onClose={() => setPreachOverlayOpen(false)}
          onPersistLocal={handleManuscriptPersistLocal}
        />
      )}
    </div>
  );
}

/* ── Mobile-Aware Workspace ── */

function MobileAwareWorkspace({
  renderCoach,
  draftPanel,
}: {
  renderCoach: () => React.ReactNode;
  draftPanel: React.ReactNode;
}) {
  const isMobile = useIsMobile();
  const [activePanel, setActivePanel] = useState<"coach" | "draft">("draft");

  if (isMobile) {
    return (
      <div className="flex-1 min-h-0 flex flex-col">
        {/* Sticky switcher */}
        <div className="flex border-b border-border/15 bg-card/40 shrink-0">
          <button
            onClick={() => setActivePanel("coach")}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-semibold transition-colors",
              activePanel === "coach"
                ? "text-accent border-b-2 border-accent bg-accent/5"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <MessageSquare className="h-3.5 w-3.5" /> Message Assistant
          </button>
          <button
            onClick={() => setActivePanel("draft")}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-semibold transition-colors",
              activePanel === "draft"
                ? "text-accent border-b-2 border-accent bg-accent/5"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <FileText className="h-3.5 w-3.5" /> Message Notes
          </button>
        </div>
        <div className="flex-1 min-h-0">
          {activePanel === "coach" ? renderCoach() : draftPanel}
        </div>
      </div>
    );
  }

  // Desktop: Message Assistant (left) + Draft (right) — resizable split panes
  return (
    <div className="flex-1 min-h-0">
      <ResizablePanelGroup direction="horizontal" className="h-full">
        <ResizablePanel defaultSize={38} minSize={28} maxSize={55} className="min-w-[340px]">
          <div className="h-full p-2 pr-1">
            {renderCoach()}
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle className="bg-transparent" />
        <ResizablePanel defaultSize={62} minSize={45}>
          <div className="h-full p-2 pl-1">{draftPanel}</div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}


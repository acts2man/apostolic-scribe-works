import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Compass, Loader2, Mic, MoreHorizontal, Plus, X } from "lucide-react";
import WorkspaceModeSwitcher, { type WorkspaceMode } from "@/components/sermon-builder/workspace/WorkspaceModeSwitcher";
import OutlineMode from "@/components/sermon-builder/workspace/OutlineMode";

import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import MySermonsView from "@/components/sermon-builder/MySermonsView";
import StarterTemplateSelector from "@/components/sermon-builder/StarterTemplateSelector";
import PreachingMode from "@/components/sermon-builder/PreachingMode";
import CoachPanel from "@/components/sermon-builder/workspace/CoachPanel";
import {
  BuildCard, DeleteMessageSheet, HandoffBanner, MoreSheet, RecentMessages, StartIntro, writtenSections,
} from "@/components/sermon-builder/BuilderParts";
import ManuscriptEditor from "@/components/manuscript/ManuscriptEditor";
import { clipboardHtml } from "@/lib/emphasis";
import { safeHtml } from "@/lib/safeHtml";
import DraftCanvas, { initSectionsFromSermon, sectionHtml, withNewContent, type DraftSection } from "@/components/sermon-builder/workspace/DraftCanvas";
import { useSermonGeneration, dismissSermonJob, type GeneratedSermon } from "@/hooks/useSermonGeneration";
import { useSermons, type SermonRow } from "@/hooks/useSermons";
import { useProfile } from "@/hooks/useProfile";
import { useSubscription } from "@/hooks/useSubscription";
import { useVoiceProfile } from "@/hooks/useVoiceProfile";
import { useWorkspaceSession } from "@/hooks/useWorkspaceSession";
import { useAuth } from "@/contexts/AuthContext";
import { useCorrectionMemory } from "@/hooks/useCorrectionMemory";
import { supabase } from "@/integrations/supabase/client";
import type { StarterTemplate } from "@/data/starterTemplates";
import { parseSermonIntoSections, PARSED_TO_DRAFT_ID } from "@/lib/parseSermonSections";
import MobileSermonBuilder from "@/components/sermon-builder/mobile/MobileSermonBuilder";
import StylePicker from "@/components/sermon-builder/StylePicker";
import DepthPicker, { type ContextTierValue } from "@/components/sermon-builder/DepthPicker";
import ComplexityPicker from "@/components/sermon-builder/ComplexityPicker";
import { resolveComplexity, sermonCredits, type WritingComplexity } from "@/lib/sermonCredits";
import MobilePreachMode from "@/components/sermon-builder/mobile/MobilePreachMode";
import { useMobileNav } from "@/contexts/MobileNavContext";
import { displayError } from "@/lib/edgeFunctionError";
import "@/styles/app/builder.css";

/**
 * Below this width the assistant has no column of its own and is raised as a
 * sheet instead (builder.css draws the same line).
 */
const assistantIsSheet = () => typeof window !== "undefined" && window.innerWidth < 1180;

/** How wide the assistant column may be dragged, given the room there is. */
const clampSplit = (width: number, total: number) =>
  Math.round(Math.max(320, Math.min(width, Math.min(640, total - 480))));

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

// Starter template (first-run "What kind of preacher are you?") → message type.
const STARTER_TO_STYLE: Record<string, string> = {
  doctrinal_revelatory: "revelatory",
  pastoral_encouraging: "topical",
  teaching_expository: "teaching",
  evangelistic_direct: "evangelistic",
  prophetic_high_intensity: "prophetic",
  narrative_story_driven: "narrative",
};

export default function SermonBuilder() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const view = searchParams.get("view");
  const initialScripture = searchParams.get("scripture");

  const fromStudy = (location.state as any)?.fromStudy;
  const fromNotes = (location.state as any)?.fromNotes;

  const { profile: voiceProfileData, isLoading: isVoiceProfileLoading, loadError: voiceProfileError } = useVoiceProfile();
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
  const { sermons, loadSermon, saveSermon, updateSermon, silentUpdateSermon, deleteSermon } = useSermons();
  const { canGenerate } = useSubscription();
  const { user, loading: authLoading, isViewingAs } = useAuth();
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

  // ── COMPLEXITY ── which writer drafts the message (standard or high). Same
  // shape as the depth: a per-message pick wins, then the saved profile default,
  // then "standard"; a pick persists, because generate-direct reads the profile.
  // With the depth it sets the credits a draft costs (shown before Generate).
  const [perMessageComplexity, setPerMessageComplexity] = useState<WritingComplexity | null>(null);
  const effectiveComplexity: WritingComplexity =
    perMessageComplexity ?? resolveComplexity(profile?.writing_complexity ?? null);
  const complexityRef = useRef<WritingComplexity>(effectiveComplexity);
  complexityRef.current = effectiveComplexity;
  const creditCost = sermonCredits(effectiveComplexity, effectiveTier);

  const handlePickComplexity = useCallback((value: WritingComplexity) => {
    setPerMessageComplexity(value);
    complexityRef.current = value;
    updateProfile.mutateAsync({ writing_complexity: value }).catch(() => {
      toast.error("Could not save that setting — the server will use your previous one.");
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

  // What is open over the page: the assistant (a sheet on narrower screens), the "more"
  // menu, or the delete confirmation. Held here so the dock's intents can open them.
  const [layer, setLayer] = useState<null | "assist" | "more" | "delete">(null);
  // A build was refused because the period's limit is used up — shown on the burden card.
  const [limitHit, setLimitHit] = useState(false);
  // Width of the assistant column once it has been dragged (null = the design's default).
  const [splitWidth, setSplitWidth] = useState<number | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [assistFocusSignal, setAssistFocusSignal] = useState(0);
  // The last build that was asked for, so a failed one can be tried again.
  const lastBuildRef = useRef<(() => void) | null>(null);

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
  // A profile that could not be read is not a missing one: do not ask an experienced member to start over.
  const needsStarterTemplate = !isVoiceProfileLoading && !voiceProfileError && !hasVoiceProfile && !selectedStarterTemplate;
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
  const [autosaveRetry, setAutosaveRetry] = useState(0);
  /** Edits made since the last write that reached the database. */
  const unsavedRef = useRef(false);
  useEffect(() => {
    if (!sermon || !activeSermonId || !user) return;
    let live = true;
    unsavedRef.current = true;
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
        .then(() => { if (live) unsavedRef.current = false; setSaveError(false); setLastSaved(new Date()); })
        .catch((e) => {
          setSaveError(true);
          console.error("[autosave] failed:", e);
          // Keep trying: without this, a dropped connection left the last edits unsaved
          // until the next keystroke. A new edit cancels this and starts its own save.
          // A message removed from My Sermons has nothing left to save to.
          if (live && !/affected 0 rows/.test(e?.message ?? "")) dbAutosaveRef.current = setTimeout(() => setAutosaveRetry((n) => n + 1), 5000);
        });
    }, 2500);
    return () => { live = false; if (dbAutosaveRef.current) clearTimeout(dbAutosaveRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftTitle, draftSections, anchorStatement, activeSermonId, activeStyle, user, autosaveRetry]);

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

    const run = () => requireStyle((style) => {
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
        writingComplexity: complexityRef.current,
      }).catch(() => {});
    });
    lastBuildRef.current = run;
    run();

    window.history.replaceState({}, document.title);
  }, [fromStudy, isVoiceProfileLoading, isProfileLoading]);

  useEffect(() => {
    if (!fromNotes || isVoiceProfileLoading || isProfileLoading || notesTriggered.current) return;
    notesTriggered.current = true;

    const run = () => requireStyle((style) => {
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
        writingComplexity: complexityRef.current,
      }).catch(() => {});
    });
    lastBuildRef.current = run;
    run();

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
        lastBuildRef.current = null;
        requireStyle((style) => { void (async () => {
          try {
            await simpleGenerate({
              scripture: scriptureRefs,
              topic: burdenText,
              userId: user.id,
              preachingStyle: style,
              contextTier: tierRef.current,
              writingComplexity: complexityRef.current,
              studyContext: {
                governing_truth: payload.governing_truth,
                deepest_tension: payload.deepest_tension,
                what_god_reveals: payload.what_god_reveals,
                what_shallow_readings_miss: payload.what_shallow_readings_miss,
                formation_purpose: payload.formation_purpose,
                suggested_message_directions: payload.suggested_message_directions,
              },
            });
            // The message is kept in My Sermons like any other build: see "Keep every message".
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

  // A build that ends without handing back a message did not finish. The hook has
  // already said why in a toast; the page keeps the failure on screen (rather than
  // flashing "Message ready") until the preacher tries again or goes back.
  const sermonRef = useRef(sermon);
  sermonRef.current = sermon;
  const sermonAtBuildStartRef = useRef<GeneratedSermon | null>(null);

  useEffect(() => {
    if (isGenerating) {
      sermonAtBuildStartRef.current = sermonRef.current;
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
        if (sermonRef.current === sermonAtBuildStartRef.current) {
          setProgressError(true);
          return () => clearProgressTimers();
        }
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

  const dismissBuildFailure = useCallback(() => {
    setProgressError(false);
    setProgressComplete(false);
    setShowProgressOverlay(false);
  }, []);

  const retryBuild = useCallback(() => {
    dismissBuildFailure();
    lastBuildRef.current?.();
  }, [dismissBuildFailure]);

  // ── Typewriter reveal: when a fresh sermon arrives, animate each section's
  //    content into the draft cards. Uses requestAnimationFrame (not setTimeout)
  //    so background-tab throttling can't strand half-written content. If the
  //    tab is hidden when the sermon lands we skip the animation entirely and
  //    paint full content, and a "Skip" control lets the user bypass it on demand. ──
  const sermonIdForTypewriterRef = useRef<string | null>(null);
  const [isTypewriting, setIsTypewriting] = useState(false);
  const skipTypewriterRef = useRef<() => void>(() => {});
  // Only a message that was just built (in this session, or a build recovered after a
  // reload) is typed in. A restored session or an opened saved message already sets its
  // sections; typing it in again re-wrote them from the original generated text, brought
  // removed sections back, and the autosave then saved that over the user's edits.
  const freshBuildRef = useRef(false);
  useEffect(() => { if (isGenerating) freshBuildRef.current = true; }, [isGenerating]);
  useEffect(() => {
    if (!sermon) return;
    if (isGenerating) return;
    const id = (sermon as any).id || sermon.title || sermon.fullText?.slice(0, 40) || null;
    if (!id || sermonIdForTypewriterRef.current === id) return;
    sermonIdForTypewriterRef.current = id;
    if (!freshBuildRef.current) return;
    freshBuildRef.current = false;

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
        // (The manuscript is part of the page now and no longer scrolls on its own,
        // so this is a no-op there: the message is written out from the top.)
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

  const handleInitialBuildRef = useRef<(prompt: string, scripture?: string) => void>(() => {});
  const handleInitialBuild = useCallback(async (prompt: string, scripture: string = "") => {
    lastBuildRef.current = () => handleInitialBuildRef.current(prompt, scripture);
    if (!canGenerate()) {
      setLimitHit(true);
      toast.error("You've reached your generation limit for this period.");
      return;
    }
    setLimitHit(false);
    requireStyle((style) => {
      generateSermon({
        // Bug A fix: the chat box is one free-text burden. Send it once via
        // context; topic stays empty (no short label to split from raw chat).
        // generateSermon joins [topic, context], so feeding prompt into both
        // produced the "<prompt>\n\n<prompt>" duplication.
        topic: "",
        // The start screen's scripture field (and the phone's) rides along here;
        // a burden typed into the assistant's own box has none.
        scripture: scripture || "",
        context: prompt,
        audience: "", tone: "", goal: "",
        useVoice: true,
        voiceProfile: voiceProfileData,
        starterTemplate: hasVoiceProfile ? undefined : selectedStarterTemplate?.profile,
        preachingStyle: style,
        contextTier: tierRef.current,
        writingComplexity: complexityRef.current,
      }).catch(() => {});
    });
  }, [voiceProfileData, hasVoiceProfile, selectedStarterTemplate, canGenerate, generateSermon, requireStyle]);
  handleInitialBuildRef.current = handleInitialBuild;

  // REPLACE the section content (matches the user-facing toast "Section replaced in draft").
  // Wipe contentHtml so the rich editor re-seeds from the new plain content cleanly.
  const handleSendToSection = useCallback((sectionId: string, content: string) => {
    setDraftSections(prev =>
      prev.map(s => s.id === sectionId
        ? withNewContent(s, content)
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

  const handleRegenerateSermonRef = useRef<(corrections: string[]) => void>(() => {});
  const handleRegenerateSermon = useCallback(async (corrections: string[]) => {
    if (!sermon) return;
    lastBuildRef.current = () => handleRegenerateSermonRef.current(corrections);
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
  handleRegenerateSermonRef.current = handleRegenerateSermon;

  // Convert-to-draft also REPLACES (wipes prior content for each mapped section).
  const handleConvertToDraft = useCallback((sectionMap: Partial<Record<string, string>>) => {
    setDraftSections(prev =>
      prev.map(s => {
        const newContent = sectionMap[s.id];
        if (!newContent) return s;
        return withNewContent(s, newContent);
      })
    );
  }, []);

  // ── Keep every message ──
  // A finished message used to live only in the open page until someone pressed Save:
  // "New message", or opening another one, threw it away with every edit. Now it goes into
  // My Sermons as soon as it is written. One insert at a time, whoever asks for it, so
  // Save, Preach and this can never make the same message twice.
  const creatingRef = useRef<Promise<string> | null>(null);
  const keepMessage = (): Promise<string> => {
    if (activeSermonId) return Promise.resolve(activeSermonId);
    if (creatingRef.current) return creatingRef.current;
    // While it is still being typed in, the page holds half a message: keep the whole one.
    const content = isTypewriting && sermon
      ? { ...(sermon as SermonContentWithManuscript), preaching_style: activeStyle ?? null }
      : buildPersistedSermonContent();
    if (!content) return Promise.reject(new Error("There is no message to save yet."));
    const run = saveSermon.mutateAsync({
      title: draftTitle || content.title || "Untitled Message",
      topic: sermon?.title || draftTitle,
      scripture: sermon?.scriptureText,
      // preaching_style is inside content, not a column field.
      content: content as GeneratedSermon,
      useVoice: true,
    }).then((row) => {
      const id = (row as { id?: string } | null)?.id;
      if (!id) throw new Error("No sermon id returned from insert");
      setActiveSermonId(id);
      setSaveError(false);
      setLastSaved(new Date());
      return id;
    }).finally(() => { creatingRef.current = null; });
    creatingRef.current = run;
    return run;
  };
  const keepMessageRef = useRef(keepMessage);
  keepMessageRef.current = keepMessage;
  const [keepRetry, setKeepRetry] = useState(0);
  useEffect(() => {
    if (!sermon || !user || isViewingAs || activeSermonId || isGenerating || isTypewriting) return;
    if (!workspace.isSettled) return;
    let live = true;
    let again: ReturnType<typeof setTimeout> | undefined;
    const t = setTimeout(() => {
      keepMessageRef.current().catch(() => {
        setSaveError(true);
        if (live) again = setTimeout(() => setKeepRetry((n) => n + 1), 8000);
      });
    }, 1200);
    return () => { live = false; clearTimeout(t); clearTimeout(again); };
  }, [sermon, user, isViewingAs, activeSermonId, isGenerating, isTypewriting, workspace.isSettled, keepRetry]);

  /** Everything on the page is stored before it is replaced. False: it is not, so stay. */
  const storeBeforeLeaving = async (): Promise<boolean> => {
    if (!sermon || !user || isViewingAs) return true;
    skipTypewriterRef.current();
    try {
      if (!activeSermonId) await keepMessage();
      else if (unsavedRef.current) {
        const content = buildPersistedSermonContent();
        if (content) await silentUpdateSermon.mutateAsync({ id: activeSermonId, title: draftTitle || content.title || "Untitled Message", content: content as GeneratedSermon });
      }
      unsavedRef.current = false;
      return true;
    } catch (e) {
      // Removed from My Sermons on purpose: there is nothing to keep.
      if (/affected 0 rows/.test((e as Error)?.message ?? "")) return true;
      setSaveError(true);
      toast.error("This message has not been saved yet, so it is still open. Check your connection and try again.", { id: "message-not-stored" });
      return false;
    }
  };

  const handleSave = async () => {
    if (!user) { toast.error("Please sign in to save"); return; }
    if (!sermon) return;
    const persistedContent = buildPersistedSermonContent();
    if (!persistedContent) return;
    setIsSaving(true);
    try {
      if (activeSermonId || creatingRef.current) {
        await updateSermon.mutateAsync({
          id: await keepMessage(),
          title: draftTitle || sermon.title || "Untitled Message",
          // preaching_style is inside content (persistedContent), not a column field.
          content: persistedContent as GeneratedSermon,
          status: currentStatus,
        });
      } else {
        await keepMessage();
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

  const startNewMessage = async () => {
    if (await storeBeforeLeaving()) clearBuilder();
  };

  const clearBuilder = () => {
    unsavedRef.current = false;
    setSermon(null);
    setDraftTitle("");
    setDraftSections(initSectionsFromSermon(null));
    setAnchorStatement("");
    console.log("[DIAG] setActiveSermonId source=clearBuilder", { to: null });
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
    setLayer(null);
    workspace.clearSession();
  };

  // React to the dock's intents for the Message section: Preach, a new message,
  // and the workspace tabs (Assistant · Outline · Manuscript · More).
  useEffect(() => {
    const intent = mobileNav.intent;
    if (!intent) return;
    if (intent === "msg-tab:preach") {
      if (sermon) {
        // As in the design: Preach opens the Preach editor, with Pulpit Mode one tap away.
        // Reading section by section stays in More.
        void openPreach();
      } else {
        toast.info("Build or load a sermon first");
      }
      mobileNav.clearIntent();
    } else if (intent === "msg-new-sermon") {
      void startNewMessage();
      setSearchParams({});
      mobileNav.clearIntent();
    } else if (intent === "msg-tab:assistant" || intent === "msg-tab:outline" || intent === "msg-tab:manuscript" || intent === "msg-tab:more") {
      if (!sermon) {
        toast.info("Build or load a sermon first");
      } else if (intent === "msg-tab:assistant") {
        // Where the assistant is a sheet, raise it; beside the draft it only needs the caret.
        if (assistantIsSheet()) setLayer("assist");
        else setAssistFocusSignal((n) => n + 1);
      } else if (intent === "msg-tab:more") {
        setLayer("more");
      } else {
        setLayer(null);
        setWorkspaceMode(intent === "msg-tab:outline" ? "outline" : "manuscript");
      }
      mobileNav.clearIntent();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobileNav.intent]);

  // Where the assistant is raised as a sheet beside the rail, Escape puts it down
  // (unless a sheet of its own is open above it, or a recording is using the key).
  useEffect(() => {
    if (layer !== "assist" || isMobile) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (document.querySelector(".mos-builder-layer:not([hidden])") || document.querySelector('[aria-label="Discard recording"]')) return;
      setLayer(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [layer, isMobile]);

  const handleLoadSermon = async (listed: SermonRow) => {
    // Already open here, perhaps with edits newer than the list's copy: just return to it.
    if (sermon && listed.id === activeSermonId) { setLayer(null); setSearchParams({}); return; }
    if (!(await storeBeforeLeaving())) return;
    let row: SermonRow;
    try {
      row = await loadSermon(listed.id);
    } catch (e) {
      toast.error(displayError(e, "That message could not be opened. Please try again."), { id: "message-open" });
      return;
    }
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
    setLayer(null);
    setSearchParams({});
  };


  // ── Things the bar, the "more" menu and the dock all reach ──

  // Open the Preach editor over the builder.
  const openPreach = async () => {
    // Bug 1b — Ensure the sermon has a DB row BEFORE opening Preach.
    // A freshly generated, never-saved sermon has activeSermonId === null;
    // without an id the Preach editor can only write to sessionStorage and
    // its edits are lost on reload while the header still says "Saved".
    // Create the row first (reusing the Builder's own insert path), adopt
    // the new id, and only then navigate — so every Preach save persists.
    if (!activeSermonId) {
      if (!user) { toast.error("Please sign in to open the Preach editor"); return; }
      if (!sermon) return;
      try {
        await keepMessage();
      } catch (e) {
        // Do NOT open the editor in a broken (id-less) state — surface it.
        console.error("[Preach] pre-open save failed:", e);
        toast.error("Couldn't open the Preach editor — saving the message failed. Please try again.");
        return;
      }
    }
    // Open Preach as an in-place overlay — no navigation, no unmount.
    setPreachOverlayOpen(true);
  };

  const handleCopy = async () => {
    if (!sermon) return;
    const parts = writtenSections(draftSections);
    const text = parts
      .map((s) => `${s.label.toUpperCase()}\n\n${s.content}`)
      .join("\n\n---\n\n");
    try {
      // With its bold, highlight and italics, for Word or Google Docs; the plain text goes along for anywhere else.
      const html = clipboardHtml(draftTitle || sermon.title || "", parts.map((s) => ({ label: s.label, html: safeHtml(sectionHtml(s)) })));
      await navigator.clipboard.write([new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([text], { type: "text/plain" }),
      })]);
      toast.success("Message copied");
    } catch {
      // A browser that cannot copy formatting still copies the words.
      try {
        await navigator.clipboard.writeText(text);
        toast.success("Message copied");
      } catch {
        toast.error("The message could not be copied. Please try again.");
      }
    }
  };

  const handleShare = async () => {
    if (!sermon) return;
    const text = `${draftTitle || sermon.title}\n\n${writtenSections(draftSections)
      .map((s) => `${s.label}: ${s.content}`)
      .join("\n\n")}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: draftTitle || sermon.title || "Message",
          text,
        });
      } else {
        await navigator.clipboard.writeText(text);
        toast.success("Copied to clipboard for sharing");
      }
    } catch {}
  };

  const handleDeleteMessage = async () => {
    setLayer(null);
    dismissSermonJob(sermon?.jobId);
    if (!activeSermonId) {
      clearBuilder();
      return;
    }
    try {
      await deleteSermon.mutateAsync(activeSermonId);
      toast.success("Message deleted");
      clearBuilder();
    } catch {
      toast.error("Failed to delete");
    }
  };

  // The pencil on a section: the assistant asks what to change. Where the
  // assistant is a sheet, it is raised as well.
  const askAssistantAbout = (sectionId: string) => {
    handleAskAssistant(sectionId);
    if (assistantIsSheet()) setLayer("assist");
  };

  // ── Subviews ──

  if (view === "drafts") {
    return (
      <div className="mx mx-main mos-builder">
        <div className="mx-ecol mx-enter mos-builder-sermons">
          <div>
            <p className="mx-eyebrow">Your messages</p>
            <h1 className="mx-v">My Sermons</h1>
          </div>
          <div>
            <MySermonsView onLoadSermon={handleLoadSermon} />
          </div>
        </div>
      </div>
    );
  }

  // Legacy fullscreen preach mode kept for backward compat. It is the "Read
  // section by section" view now, and it sits over the builder rather than
  // replacing it, so the assistant and the draft stay mounted underneath.
  const reader = showPreaching && sermon ? (
    <PreachingMode
      sermon={sermon}
      onClose={() => setShowPreaching(false)}
      draftSections={draftSections}
      title={draftTitle}
      anchorStatement={anchorStatement}
    />
  ) : null;

  // ── Pieces both layouts share ──

  // Until the saved session has been read there is nothing to show yet: a message
  // may be about to come back, and the start screen should not flash first.
  const settling = !sermon && !showProgressOverlay && !(fromStudy || fromNotes) && (authLoading || (!!user && !workspace.isSettled));
  const phase: "wait" | "start" | "building" | "work" = showProgressOverlay ? "building" : sermon ? "work" : settling ? "wait" : "start";

  const messageTitle = draftTitle || sermon?.title || "Untitled Message";
  const savedNote = lastSaved ? `Saved ${lastSaved.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : null;
  const isDefaultStyle = !!effectiveStyle && effectiveStyle === profile?.preaching_style;

  const stylePicker = (variant: "set" | "pick") => (
    <StylePicker
      variant={variant}
      value={effectiveStyle}
      onChange={handlePickStyle}
      needed={styleNeeded}
      onSetDefault={handleSetDefaultStyle}
      isDefault={isDefaultStyle}
      defaultValue={profile?.preaching_style ?? null}
    />
  );
  const depthPicker = (variant: "set" | "pick") => (
    <DepthPicker
      variant={variant}
      value={effectiveTier}
      onChange={handlePickTier}
      creditsFor={(tier) => sermonCredits(effectiveComplexity, tier)}
    />
  );
  const complexityPicker = (variant: "set" | "pick") => (
    <ComplexityPicker
      variant={variant}
      value={effectiveComplexity}
      onChange={handlePickComplexity}
      creditsFor={(c) => sermonCredits(c, effectiveTier)}
    />
  );

  // Message type and Voice reference, as the two rows under the burden card.
  const startSettings = (
    <div>
      <div className="mx-bsets">
        {stylePicker("set")}
        {complexityPicker("set")}
        {depthPicker("set")}
      </div>
      {styleNeeded && <p className="mx-bneed" role="alert">Pick a style to continue.</p>}
    </div>
  );

  const banner = studyBanner
    ? <HandoffBanner scripture={studyBanner.scripture} onDismiss={() => setStudyBanner(null)} />
    : null;

  // Starter template for new users
  const starter = needsStarterTemplate && !isAutoBuilding && !sermon ? (
    <StarterTemplateSelector
      onSelect={(template) => {
        setSelectedStarterTemplate(template);
        // The template already says how they preach: pre-pick the matching message type, so
        // the builder does not ask "Pick a style to continue" straight after "Style set".
        const asType = STARTER_TO_STYLE[template.key];
        if (asType && !effectiveStyle) handlePickStyle(asType);
        toast.success(`Style set: ${template.label}`);
      }}
      onSkip={() => navigate("/knowledge")}
    />
  ) : null;

  const buildCard = (
    <BuildCard
      step={animatedStep}
      labels={PROGRESS_LABELS}
      complete={progressComplete}
      error={progressError}
      phase={generationPhase}
      onRetry={lastBuildRef.current ? retryBuild : undefined}
      onBack={dismissBuildFailure}
      backLabel={sermon ? "Back to your message" : "Back to your burden"}
    />
  );

  const draftPanel = workspaceMode === "outline" ? (
    <OutlineMode
      title={draftTitle}
      anchorStatement={anchorStatement}
      sections={draftSections}
      onSectionsChange={setDraftSections}
    />
  ) : (
    <DraftCanvas
      sermon={sermon ?? null}
      title={draftTitle}
      onTitleChange={setDraftTitle}
      sections={draftSections}
      onSectionsChange={setDraftSections}
      anchorStatement={anchorStatement}
      onAnchorChange={setAnchorStatement}
      onAskAssistant={askAssistantAbout}
      activeEditSectionId={activeEditSectionId}
      isTyping={isTypewriting}
      onSkipTyping={handleSkipTypewriter}
    />
  );

  const overPage = (
    <>
      <MoreSheet
        open={layer === "more" && !!sermon}
        onClose={() => setLayer(null)}
        title={messageTitle}
        saved={!!activeSermonId}
        isSaving={isSaving}
        savedNote={savedNote}
        saveError={saveError}
        onSave={handleSave}
        onCopy={handleCopy}
        onPreach={() => { void openPreach(); }}
        onRead={isMobile ? () => setMobilePreachOpen(true) : () => setShowPreaching(true)}
        onShare={handleShare}
        onGuide={() => navigate("/sermons/getting-started")}
        onNew={() => void startNewMessage()}
        onDelete={() => setLayer("delete")}
        mode={workspaceMode === "outline" ? "outline" : "manuscript"}
        onMode={isMobile ? setWorkspaceMode : undefined}
      />
      <DeleteMessageSheet
        open={layer === "delete" && !!sermon}
        title={messageTitle}
        onCancel={() => setLayer(null)}
        onConfirm={handleDeleteMessage}
      />
    </>
  );

  // ═══ PREACH — in-place overlay (keeps Builder + CoachPanel mounted) ═══
  const preachEditor = preachOverlayOpen && sermon ? (
    <ManuscriptEditor
      sermonId={activeSermonId}
      initialTitle={draftTitle}
      initialAnchorStatement={anchorStatement}
      initialSections={draftSections}
      onClose={() => setPreachOverlayOpen(false)}
      onPersistLocal={handleManuscriptPersistLocal}
    />
  ) : null;

  // ── MOBILE LAYOUT ──
  if (isMobile) {
    const handleMobileGenerate = async (burdenText: string, scripture: string) => {
      // Same path as the desktop burden card: one burden, sent once, with the
      // scripture beside it (see handleInitialBuild).
      await handleInitialBuild(burdenText, scripture || "");
    };

    return (
      <>
        <MobileSermonBuilder
          phase={phase}
          sermon={sermon}
          activeSermonId={activeSermonId}
          draftTitle={draftTitle}
          draftSections={draftSections}
          isGenerating={isGenerating}
          sermons={sermons}
          onLoadSermon={handleLoadSermon}
          onBack={() => void startNewMessage()}
          onGenerate={handleMobileGenerate}
          initialScripture={initialScripture ?? ""}
          limitHit={limitHit}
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
          assistantOpen={layer === "assist"}
          onAssistant={(open) => setLayer(open ? "assist" : null)}
          onMore={() => setLayer("more")}
          intro={banner}
          starterSlot={starter}
          styleSlot={startSettings}
          creditCost={creditCost}
          barSlot={<>{stylePicker("pick")}{complexityPicker("pick")}{depthPicker("pick")}</>}
          buildSlot={buildCard}
          draftSlot={draftPanel}
        />
        {overPage}
        {reader}
        {preachEditor}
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

  const onSplitPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    e.preventDefault();
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    handle.classList.add("mx-drag");
    const left = wrap.getBoundingClientRect().left;
    const move = (ev: PointerEvent) => setSplitWidth(clampSplit(ev.clientX - left - 6, wrap.clientWidth));
    const up = () => {
      handle.classList.remove("mx-drag");
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  };
  const onSplitKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const wrap = wrapRef.current;
    if (!wrap || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    e.preventDefault();
    const now = splitWidth ?? wrap.querySelector<HTMLElement>(".mx-bcol")?.offsetWidth ?? 390;
    setSplitWidth(clampSplit(now + (e.key === "ArrowLeft" ? -24 : 24), wrap.clientWidth));
  };

  return (
    <div className={cn("mx mx-main mos-builder", phase === "work" && "mx-reading")} data-phase={phase}>
      {/* The bar. Kept on one row at desk widths; where the assistant is a sheet it wraps and gains an Assistant button. */}
      {phase === "work" && (
        <div key="bar" className="mx-bbar">
          <button type="button" className="mx-icon-btn mx-phoneonly" onClick={() => void startNewMessage()} aria-label="Back to start"><ArrowLeft strokeWidth={2} /></button>
          <button type="button" className="mx-btn mx-sm mx-deskonly mos-builder-new" onClick={() => void startNewMessage()} title="New message" aria-label="New message"><Plus strokeWidth={2} /><span>New message</span></button>
          {stylePicker("pick")}
          {complexityPicker("pick")}
          {depthPicker("pick")}
          <span className="mx-sp" />
          <button type="button" className="mx-btn mx-ghost mx-sm mos-builder-midonly" onClick={() => setLayer("assist")}><Mic /> Assistant</button>
          <button
            type="button"
            className="mx-icon-btn mx-deskonly mos-builder-guide"
            onClick={() => navigate("/sermons/getting-started")}
            title="Getting Started guide"
            aria-label="Getting Started guide"
          >
            <Compass />
          </button>
          <WorkspaceModeSwitcher className="mx-deskonly" mode={workspaceMode} onChange={(m) => {
            if (m === "preach") void openPreach();
            // Outline and Manuscript stay in split view
            else setWorkspaceMode(m);
          }} />
          {saveError ? (
            <span className="mx-bsaved mx-err mx-deskonly" role="alert">Couldn’t save — your changes may not be stored</span>
          ) : savedNote ? (
            <span className="mx-bsaved mx-deskonly">{savedNote}</span>
          ) : null}
          <button type="button" className="mx-btn mx-sm mx-deskonly" onClick={handleSave} disabled={isSaving}>
            {isSaving && <Loader2 className="mos-builder-spin" />}
            {activeSermonId ? "Update" : "Save"}
          </button>
          <button type="button" className="mx-icon-btn mx-deskonly" onClick={() => setLayer("more")} aria-label="More" title="More"><MoreHorizontal /></button>
        </div>
      )}

      {/* Study handoff banner */}
      {phase === "work" && banner && <div key="banner" className="mos-builder-workbanner">{banner}</div>}

      {/* Generation progress — steps through Burden→Format, and stays up if the build fails */}
      {phase === "building" && <div key="build">{buildCard}</div>}

      {phase === "wait" && <div key="wait" className="mx-ecol mos-builder-wait" aria-busy="true" aria-label="Opening the Message Builder"><i /><i /><i /></div>}

      {/* The stage. The assistant is one component in one place for the whole visit —
          the burden card on the start screen, the conversation beside the draft in
          the workspace — so its thread survives the move from one to the other. */}
      <div
        key="stage"
        ref={wrapRef}
        className={phase === "work" ? "mx-bwrap" : phase === "start" ? "mx-ecol mx-enter mos-builder-startcol" : "mos-builder-off"}
        style={phase === "work" && splitWidth ? ({ "--mx-bw": `${splitWidth}px` } as React.CSSProperties) : undefined}
      >
        {phase === "start" && <StartIntro key="intro">{banner}</StartIntro>}
        {phase === "start" && starter && <div key="starter">{starter}</div>}

        <div
          key="assistant"
          className={phase === "work" ? cn("mx-bcol", layer === "assist" && "mos-builder-raised") : "mos-builder-ask"}
          role={phase === "work" ? "complementary" : undefined}
          aria-label={phase === "work" ? "Message Assistant" : undefined}
        >
          {phase === "work" && (
            <div className="mos-builder-raisedhead">
              <span className="mx-grip" />
              <button type="button" className="mx-x" aria-label="Close the assistant" onClick={() => setLayer(null)}><X strokeWidth={2} /></button>
            </div>
          )}
          <CoachPanel
            variant={phase === "work" ? "panel" : "start"}
            initialScripture={initialScripture ?? ""}
            limitHit={limitHit}
            creditCost={creditCost}
            focusSignal={assistFocusSignal}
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
        </div>

        {phase === "work" && layer === "assist" && (
          <button key="assist-scrim" type="button" className="mx-scrim mos-builder-midscrim" aria-label="Close the assistant" tabIndex={-1} onClick={() => setLayer(null)} />
        )}

        {phase === "work" && (
          <div
            key="split"
            className="mx-bsplit"
            role="separator"
            aria-orientation="vertical"
            aria-label="Drag to resize the assistant"
            aria-valuenow={splitWidth ?? 390}
            aria-valuemin={320}
            aria-valuemax={640}
            tabIndex={0}
            onPointerDown={onSplitPointerDown}
            onKeyDown={onSplitKeyDown}
          >
            <i />
          </div>
        )}

        {phase === "work" && <div key="draft" className="mos-builder-draftcol">{draftPanel}</div>}

        {phase === "start" && <div key="sets">{startSettings}</div>}
        {phase === "start" && <RecentMessages key="recent" sermons={sermons} onOpen={handleLoadSermon} />}
      </div>

      {overPage}
      {reader}

      {preachEditor}
    </div>
  );
}

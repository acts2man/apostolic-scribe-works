import { useState, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Save, Eye, List, Loader2, Mic, Cross, ChevronDown, Monitor, RefreshCw, BarChart3, Check, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { toast } from "sonner";
import type { GeneratedSermon, VoiceMatchData } from "@/hooks/useSermonGeneration";
import { useSermons } from "@/hooks/useSermons";
import { useAuth } from "@/contexts/AuthContext";
import SermonStatusBadge from "./SermonStatusBadge";
import VersionHistory from "./VersionHistory";
import PreachingMode from "./PreachingMode";
import ComparisonView from "./ComparisonView";
import SermonEditor from "./editor/SermonEditor";
import LiveVoiceCoach from "./LiveVoiceCoach";
import WhyThisWasBuiltThisWay from "./WhyThisWasBuiltThisWay";
import { useCorrectionMemory } from "@/hooks/useCorrectionMemory";

interface Props {
  sermon: GeneratedSermon;
  onBack: () => void;
  onEnhance: (section: string, content: string) => Promise<string>;
  useVoice: boolean;
  sermonMeta?: { topic?: string; scripture?: string; audience?: string; tone?: string; goal?: string };
  sermonId?: string | null;
}

function getTitle(sermon: GeneratedSermon): string {
  return sermon.title || sermon.titles?.[0] || "Untitled Sermon";
}

function sermonToHTML(sermon: GeneratedSermon): string {
  const parts: string[] = [];
  // New structure
  if (sermon.scriptureText) {
    parts.push(`<h1>${getTitle(sermon)}</h1>`);
    parts.push(`<h2>Scripture</h2>`);
    parts.push(`<p><em>${sermon.scriptureText}</em></p>`);
    if (sermon.supportingScripture) parts.push(`<p><em>${sermon.supportingScripture}</em></p>`);
    parts.push(`<p><strong>"${sermon.anchorStatement}"</strong></p>`);
    parts.push(`<h2>Opening Connection</h2>`);
    parts.push(`<p>${sermon.openingConnection}</p>`);
    parts.push(`<h2>Context</h2>`);
    parts.push(`<p>${sermon.context}</p>`);
    parts.push(`<h2>Tension</h2>`);
    parts.push(`<p>${sermon.tension}</p>`);
    if (sermon.revelation1) {
      parts.push(`<h2>${sermon.revelation1.heading}</h2>`);
      parts.push(`<p>${sermon.revelation1.content}</p>`);
    }
    if (sermon.revelation2) {
      parts.push(`<h2>${sermon.revelation2.heading}</h2>`);
      parts.push(`<p>${sermon.revelation2.content}</p>`);
    }
    if (sermon.revelation3) {
      parts.push(`<h2>${sermon.revelation3.heading}</h2>`);
      parts.push(`<p>${sermon.revelation3.content}</p>`);
    }
    parts.push(`<h2>Application</h2>`);
    parts.push(`<p>${sermon.application}</p>`);
    parts.push(`<h2>Prophetic Build</h2>`);
    parts.push(`<p>${sermon.propheticBuild}</p>`);
    parts.push(`<h2>Altar Call</h2>`);
    parts.push(`<p>${sermon.altarCall}</p>`);
  } else {
    // Legacy fallback
    parts.push(`<h1>${sermon.titles?.[0] || "Untitled"}</h1>`);
    if (sermon.bigIdea) parts.push(`<p><em>"${sermon.bigIdea}"</em></p>`);
    if (sermon.hook) { parts.push(`<h2>Opening</h2>`); parts.push(`<p>${sermon.hook}</p>`); }
    sermon.points?.forEach(pt => {
      parts.push(`<h2>${pt.title}</h2>`);
      parts.push(`<p>${pt.sub}</p>`);
    });
    if (sermon.application) { parts.push(`<h2>Application</h2>`); parts.push(`<p>${sermon.application}</p>`); }
    if (sermon.closing) { parts.push(`<h2>Closing</h2>`); parts.push(`<p>${sermon.closing}</p>`); }
  }
  return parts.join("\n");
}

export default function SermonOutput({ sermon, onBack, onEnhance, useVoice, sermonMeta, sermonId }: Props) {
  const [viewMode, setViewMode] = useState<"outline" | "manuscript" | "clean">("outline");
  const [localSermon, setLocalSermon] = useState<GeneratedSermon>(sermon);
  const [manuscriptHTML, setManuscriptHTML] = useState(() => sermonToHTML(sermon));
  const [isSaving, setIsSaving] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(sermonId || null);
  const [currentStatus, setCurrentStatus] = useState("idea");
  const [showPreaching, setShowPreaching] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const autosaveRef = useRef<ReturnType<typeof setTimeout>>();
  const originalHTMLRef = useRef<string>(sermonToHTML(sermon));
  const { user } = useAuth();
  const { saveSermon, updateSermon, silentUpdateSermon } = useSermons();
  const { submitRevisionComparison } = useCorrectionMemory();

  const handleRegenerateSection = useCallback(async (section: string, corrections: string[]) => {
    setIsRegenerating(true);
    try {
      const { data, error } = await invokeEdgeFunction("orchestrator", {
          action: "regenerate-section",
          source_feature: "voice-coach",
          sermon: localSermon,
          sermon_id: savedId,
          target_section: section,
          corrections,
          useVoice: true,
          topic: localSermon.title || sermonMeta?.topic,
          scripture: localSermon.scriptureText || sermonMeta?.scripture,
          audience: sermonMeta?.audience,
          tone: sermonMeta?.tone,
          goal: sermonMeta?.goal,
        }, TIMEOUT.GENERATION);
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      // Silently preserve identity — never let a rebuild change title/scripture
      const updated = {
        ...localSermon,
        ...data,
        title: localSermon.title || data.title,
        scriptureText: localSermon.scriptureText || data.scriptureText,
      };
      setLocalSermon(updated);
      setManuscriptHTML(sermonToHTML(updated));
      toast.success(`${section} section rebuilt with your coaching`);
    } catch (e: any) {
      toast.error(displayError(e, "Failed to rebuild section"));
    } finally {
      setIsRegenerating(false);
    }
  }, [localSermon, savedId, sermonMeta]);

  const handleRegenerateSermon = useCallback(async (corrections: string[]) => {
    setIsRegenerating(true);
    try {
      const { data, error } = await invokeEdgeFunction("orchestrator", {
          action: "regenerate",
          source_feature: "voice-coach",
          sermon: localSermon,
          sermon_id: savedId,
          corrections,
          useVoice: true,
          topic: localSermon.title || sermonMeta?.topic,
          scripture: localSermon.scriptureText || sermonMeta?.scripture,
          audience: sermonMeta?.audience,
          tone: sermonMeta?.tone,
          goal: sermonMeta?.goal,
        }, TIMEOUT.GENERATION);
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const updated = data as GeneratedSermon;
      // Silent identity enforcement — always preserve title and scripture from current sermon
      if (!updated.title || updated.title !== localSermon.title) updated.title = localSermon.title || updated.title;
      if (!updated.scriptureText || updated.scriptureText !== localSermon.scriptureText) updated.scriptureText = localSermon.scriptureText || updated.scriptureText;
      setLocalSermon(updated);
      setManuscriptHTML(sermonToHTML(updated));
      toast.success("Message rebuilt with your coaching adjustments");
    } catch (e: any) {
      toast.error(displayError(e, "Failed to rebuild message"));
    } finally {
      setIsRegenerating(false);
    }
  }, [localSermon, savedId, sermonMeta]);

  /** Extract title from editor H1 if present */
  const extractTitleFromHTML = (html: string): string | null => {
    const match = html.match(/<h1[^>]*>(.*?)<\/h1>/i);
    if (match) {
      const text = match[1].replace(/<[^>]+>/g, "").trim();
      if (text.length > 0) return text;
    }
    return null;
  };

  const handleManuscriptChange = useCallback((html: string) => {
    setManuscriptHTML(html);

    // Update localSermon title from H1 changes
    const extractedTitle = extractTitleFromHTML(html);
    if (extractedTitle && extractedTitle !== localSermon.title) {
      setLocalSermon(prev => ({ ...prev, title: extractedTitle }));
    }

    if (autosaveRef.current) clearTimeout(autosaveRef.current);
    autosaveRef.current = setTimeout(() => {
      if (savedId && user) {
        const newTitle = extractTitleFromHTML(html);
        silentUpdateSermon.mutateAsync({
          id: savedId,
          title: newTitle || undefined,
          content: { ...localSermon, title: newTitle || localSermon.title, _manuscriptHTML: html } as any,
        }).then(() => setLastSaved(new Date())).catch(() => {});
      }
    }, 3000);
  }, [savedId, user, localSermon, silentUpdateSermon]);

  const handleEnhanceSelection = useCallback(async (action: string, text: string): Promise<string> => {
    try {
      const enhanced = await onEnhance(action, text);
      toast.success("Content enhanced");
      return enhanced;
    } catch {
      toast.error("Enhancement failed");
      return text;
    }
  }, [onEnhance]);

  const handleSave = async () => {
    if (!user) { toast.error("Please sign in to save sermons"); return; }
    setIsSaving(true);
    try {
      const contentToSave = { ...localSermon, _manuscriptHTML: manuscriptHTML } as any;
      
      // Check for revision comparison — if user edited significantly
      const currentHTML = manuscriptHTML;
      const originalHTML = originalHTMLRef.current;
      if (currentHTML && originalHTML && currentHTML !== originalHTML && currentHTML.length > 100) {
        // Submit revision comparison in background (don't block save)
        submitRevisionComparison(originalHTML, currentHTML, {
          sermonId: savedId,
          scriptureRefs: sermonMeta?.scripture ? [sermonMeta.scripture] : [],
          sourceFeature: "sermon_editor",
        }).catch(() => {});
        // Update the original ref so we don't re-compare
        originalHTMLRef.current = currentHTML;
      }
      
      if (savedId) {
        await updateSermon.mutateAsync({ id: savedId, title: getTitle(localSermon), content: contentToSave, status: currentStatus });
      } else {
        const result = await saveSermon.mutateAsync({
          title: getTitle(localSermon),
          topic: sermonMeta?.topic,
          scripture: sermonMeta?.scripture,
          audience: sermonMeta?.audience,
          tone: sermonMeta?.tone,
          goal: sermonMeta?.goal,
          content: contentToSave,
          useVoice,
        });
        setSavedId((result as any)?.id || null);
      }
      setLastSaved(new Date());
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    setCurrentStatus(newStatus);
    if (savedId) await updateSermon.mutateAsync({ id: savedId, status: newStatus });
  };

  const handleRestoreVersion = (content: GeneratedSermon) => {
    setLocalSermon(content);
    setManuscriptHTML(sermonToHTML(content));
    toast.success("Version restored");
  };

  if (showPreaching) {
    return <PreachingMode sermon={localSermon} onClose={() => setShowPreaching(false)} />;
  }

  const isNewStructure = !!localSermon.scriptureText;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top bar — mobile-optimized layout */}
      <div className="md:hidden flex items-center justify-between gap-2 px-1">
        <button
          onClick={onBack}
          className="text-sm font-medium text-foreground/80 px-2 py-1 -ml-2 active:opacity-60"
          aria-label="Back"
        >
          ← Back
        </button>
        <h2 className="flex-1 min-w-0 text-sm font-semibold text-foreground text-center truncate px-2">
          {getTitle(localSermon)}
        </h2>
        <Button
          className="bg-accent text-accent-foreground hover:bg-accent/90 h-8 px-3"
          size="sm"
          onClick={handleSave}
          disabled={isSaving}
        >
          {isSaving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
        </Button>
      </div>

      {/* Desktop top bar */}
      <div className="hidden md:flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" size="sm" onClick={onBack}>← Back to Builder</Button>
        <div className="flex items-center gap-2">
          <SermonStatusBadge status={currentStatus} onStatusChange={handleStatusChange} editable />
          {useVoice && (
            <span className="text-xs text-accent flex items-center gap-1.5 bg-accent/10 px-2.5 py-1 rounded-full">
              <Mic className="h-3 w-3" /> Personalized
            </span>
          )}
          {lastSaved && (
            <span className="text-xs text-muted-foreground">
              Saved {lastSaved.toLocaleTimeString()}
            </span>
          )}
          <Button variant="outline" size="sm" onClick={() => setShowPreaching(true)} className="gap-1.5">
            <Monitor className="h-3.5 w-3.5" /> Preach
          </Button>
          <Button
            className="bg-accent text-accent-foreground hover:bg-accent/90"
            size="sm"
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Save className="h-3 w-3 mr-1" />}
            {savedId ? "Update" : "Save Draft"}
          </Button>
        </div>
      </div>

      {/* View mode toggle */}
      <div className="glass-card p-3 flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">View Mode</span>
        <div className="flex gap-1 bg-muted/50 rounded-lg p-0.5">
          <button
            onClick={() => setViewMode("outline")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === "outline" ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <List className="h-3 w-3 inline mr-1" />Outline
          </button>
          <button
            onClick={() => setViewMode("clean")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === "clean" ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Cross className="h-3 w-3 inline mr-1" />Clean Text
          </button>
          <button
            onClick={() => setViewMode("manuscript")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === "manuscript" ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Eye className="h-3 w-3 inline mr-1" />Manuscript Editor
          </button>
        </div>
      </div>

      {/* Voice Match Panel */}

      {viewMode === "clean" ? (
        <div className="glass-card p-8 prose prose-invert max-w-none">
          <div className="whitespace-pre-wrap text-foreground leading-relaxed text-base font-serif">
            {localSermon.fullText || (() => {
              // Fallback: assemble clean text from fields
              const s = localSermon;
              const parts = [
                s.title || "",
                "",
                s.scriptureText || "",
                "",
                s.openingConnection || "",
                "",
                s.context || "",
                "",
                s.tension || "",
                "",
                s.revelation1?.content || "",
                "",
                s.revelation2?.content || "",
                "",
                s.revelation3?.content || "",
                "",
                s.application || "",
                "",
                s.propheticBuild || "",
                "",
                s.altarCall || "",
              ].filter((p, i, arr) => p !== "" || (i > 0 && arr[i-1] !== ""));
              return parts.join("\n");
            })()}
          </div>
        </div>
      ) : viewMode === "outline" ? (
        isNewStructure ? <NewOutlineView sermon={localSermon} /> : <LegacyOutlineView sermon={localSermon} />
      ) : (
        <SermonEditor
          content={manuscriptHTML}
          onChange={handleManuscriptChange}
          onEnhanceSelection={handleEnhanceSelection}
          placeholder="Start writing your sermon..."
        />
      )}

      {/* Live Voice Coach — conversational refinement */}
      <LiveVoiceCoach
        sermon={localSermon}
        sermonId={savedId}
        onRegenerateSection={handleRegenerateSection}
        onRegenerateSermon={handleRegenerateSermon}
        isRegenerating={isRegenerating}
      />

      {/* Why This Was Built This Way — deep architecture reasoning */}
      <WhyThisWasBuiltThisWay sermon={localSermon} sermonId={savedId} />

      {/* Voice Match Panel (kept but improved) */}
      {localSermon._voiceMatch && <VoiceMatchPanel match={localSermon._voiceMatch} />}

      {/* Version Comparison — Phase 4 */}
      <ComparisonView
        currentSermon={localSermon}
        versions={[]}
      />

      <VersionHistory
        sermonId={savedId || undefined}
        currentContent={localSermon}
        onRestore={handleRestoreVersion}
      />
    </div>
  );
}

/* ═══════ SECTION LABELS for UI ═══════ */
import { SECTION_LABEL_CONFIG, SECTION_ICONS } from "@/components/icons/SectionIcons";
import type { LucideIcon } from "lucide-react";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

function SectionCard({ label, Icon, children, defaultOpen = true }: { label: string; Icon: LucideIcon; children: React.ReactNode; defaultOpen?: boolean }) {
  return (
    <Collapsible defaultOpen={defaultOpen}>
      <div className="glass-card p-5">
        <CollapsibleTrigger className="flex items-center justify-between w-full">
          <h3 className="font-display text-sm font-semibold text-accent uppercase tracking-wider flex items-center gap-2">
            <Icon className="h-4 w-4" /> {label}
          </h3>
          <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform" />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="mt-3">{children}</div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

function NewOutlineView({ sermon }: { sermon: GeneratedSermon }) {
  return (
    <Tabs defaultValue="full" className="w-full">
      <TabsList className="w-full justify-start bg-muted/50 flex-wrap h-auto gap-0.5 p-1">
        <TabsTrigger value="full">Full Outline</TabsTrigger>
        <TabsTrigger value="titles">Titles</TabsTrigger>
        <TabsTrigger value="revelation">Revelation</TabsTrigger>
        <TabsTrigger value="apostolic">Apostolic Insight</TabsTrigger>
        <TabsTrigger value="altar">Altar Call</TabsTrigger>
      </TabsList>

      <TabsContent value="full" className="space-y-4 mt-4">
        {/* Scripture Text */}
        <SectionCard label="Scripture Text" Icon={SECTION_ICONS.scripture}>
          <p className="text-foreground leading-relaxed italic">{sermon.scriptureText}</p>
          {sermon.supportingScripture && (
            <p className="text-muted-foreground leading-relaxed italic mt-2">{sermon.supportingScripture}</p>
          )}
        </SectionCard>

        {/* Anchor Statement */}
        <div className="glass-card p-5 border-l-4 border-accent">
          <h3 className="font-display text-xs font-semibold text-accent uppercase tracking-wider mb-2 flex items-center gap-2">
            <SECTION_ICONS.anchor className="h-3.5 w-3.5" /> Anchor Statement
          </h3>
          <p className="text-foreground text-lg font-medium italic">"{sermon.anchorStatement}"</p>
          {sermon.anchorSupports?.length ? (
            <div className="mt-3 space-y-1">
              {sermon.anchorSupports.map((s, i) => (
                <p key={i} className="text-sm text-muted-foreground">• {s}</p>
              ))}
            </div>
          ) : null}
        </div>

        {/* Opening Connection */}
        <SectionCard label="Opening Connection" Icon={SECTION_ICONS.connection}>
          <p className="text-foreground leading-relaxed whitespace-pre-line">{sermon.openingConnection}</p>
        </SectionCard>

        {/* Context */}
        <SectionCard label="Context" Icon={SECTION_ICONS.context}>
          <p className="text-foreground leading-relaxed whitespace-pre-line">{sermon.context}</p>
        </SectionCard>

        {/* Tension */}
        <SectionCard label="Tension" Icon={SECTION_ICONS.tension}>
          <p className="text-foreground leading-relaxed whitespace-pre-line">{sermon.tension}</p>
        </SectionCard>

        {/* Revelation Movements */}
        {sermon.revelation1 && (
          <SectionCard label={`Revelation 1 — ${sermon.revelation1.heading}`} Icon={SECTION_ICONS.revelation}>
            <p className="text-foreground leading-relaxed whitespace-pre-line">{sermon.revelation1.content}</p>
          </SectionCard>
        )}
        {sermon.revelation2 && (
          <SectionCard label={`Revelation 2 — ${sermon.revelation2.heading}`} Icon={SECTION_ICONS.revelation}>
            <p className="text-foreground leading-relaxed whitespace-pre-line">{sermon.revelation2.content}</p>
          </SectionCard>
        )}
        {sermon.revelation3 && (
          <SectionCard label={`Revelation 3 — ${sermon.revelation3.heading}`} Icon={SECTION_ICONS.revelation}>
            <p className="text-foreground leading-relaxed whitespace-pre-line">{sermon.revelation3.content}</p>
          </SectionCard>
        )}

        {/* Application */}
        <SectionCard label="Deep Application" Icon={SECTION_ICONS.application}>
          <p className="text-foreground leading-relaxed whitespace-pre-line">{sermon.application}</p>
        </SectionCard>

        {/* Prophetic Build */}
        <SectionCard label="Prophetic Build" Icon={SECTION_ICONS.build}>
          <p className="text-foreground leading-relaxed whitespace-pre-line">{sermon.propheticBuild}</p>
        </SectionCard>

        {/* Altar Call */}
        <SectionCard label="Altar Call" Icon={SECTION_ICONS.altar}>
          <p className="text-foreground leading-relaxed whitespace-pre-line">{sermon.altarCall}</p>
        </SectionCard>

        {/* Apostolic Insight */}
        {sermon.apostolicInsight && <ApostolicInsightSection insight={sermon.apostolicInsight} />}
      </TabsContent>

      <TabsContent value="titles" className="mt-4">
        <div className="glass-card p-5 space-y-3">
          <h3 className="font-display text-sm font-semibold text-accent uppercase tracking-wider mb-3">Title</h3>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/5">
            <span className="text-accent font-bold">★</span>
            <span className="text-foreground font-semibold text-lg">{sermon.title}</span>
          </div>
          {sermon.titleAlternatives?.map((t, i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
              <span className="text-muted-foreground font-bold">{i + 1}.</span>
              <span className="text-foreground font-medium">{t}</span>
            </div>
          ))}
        </div>
      </TabsContent>

      <TabsContent value="revelation" className="mt-4 space-y-4">
        {sermon.revelation1 && (
          <SectionCard label={`Movement 1 — ${sermon.revelation1.heading}`} Icon={SECTION_ICONS.revelation}>
            <p className="text-foreground leading-relaxed whitespace-pre-line">{sermon.revelation1.content}</p>
          </SectionCard>
        )}
        {sermon.revelation2 && (
          <SectionCard label={`Movement 2 — ${sermon.revelation2.heading}`} Icon={SECTION_ICONS.revelation}>
            <p className="text-foreground leading-relaxed whitespace-pre-line">{sermon.revelation2.content}</p>
          </SectionCard>
        )}
        {sermon.revelation3 && (
          <SectionCard label={`Movement 3 — ${sermon.revelation3.heading}`} Icon={SECTION_ICONS.revelation}>
            <p className="text-foreground leading-relaxed whitespace-pre-line">{sermon.revelation3.content}</p>
          </SectionCard>
        )}
      </TabsContent>

      <TabsContent value="apostolic" className="mt-4">
        {sermon.apostolicInsight ? (
          <ApostolicInsightSection insight={sermon.apostolicInsight} />
        ) : (
          <div className="glass-card p-5 text-center text-muted-foreground text-sm">
            Apostolic insight will appear here once a sermon is generated.
          </div>
        )}
      </TabsContent>

      <TabsContent value="altar" className="mt-4 space-y-4">
        <SectionCard label="Prophetic Build" Icon={SECTION_ICONS.build}>
          <p className="text-foreground leading-relaxed whitespace-pre-line">{sermon.propheticBuild}</p>
        </SectionCard>
        <SectionCard label="Altar Call" Icon={SECTION_ICONS.altar}>
          <p className="text-foreground leading-relaxed whitespace-pre-line">{sermon.altarCall}</p>
        </SectionCard>
      </TabsContent>
    </Tabs>
  );
}

function ApostolicInsightSection({ insight }: { insight: GeneratedSermon["apostolicInsight"] }) {
  if (!insight) return null;
  return (
    <Collapsible defaultOpen>
      <div className="glass-card p-5 border-l-4 border-accent">
        <CollapsibleTrigger className="flex items-center justify-between w-full">
          <h3 className="font-display text-sm font-semibold text-accent uppercase tracking-wider flex items-center gap-2">
            <Cross className="h-4 w-4" /> Apostolic Insight
          </h3>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="mt-3 space-y-4">
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Doctrinal Connections</h4>
              <div className="space-y-1.5">
                {insight.doctrinalConnections.map((c, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-accent font-bold text-sm mt-0.5">•</span>
                    <span className="text-sm text-foreground">{c}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Key Emphasis Points</h4>
              <div className="flex flex-wrap gap-2">
                {insight.emphasisPoints.map((p, i) => (
                  <span key={i} className="text-xs bg-accent/10 text-accent px-2.5 py-1 rounded-full font-medium">{p}</span>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Suggested Direction</h4>
              <p className="text-sm text-foreground leading-relaxed italic border-l-2 border-accent/30 pl-3">
                {insight.preachingDirection}
              </p>
            </div>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

/* Voice Match Panel */
function VoiceMatchPanel({ match }: { match: VoiceMatchData }) {
  const [expanded, setExpanded] = useState(false);
  const score = match.overall_score;
  const scoreColor = score >= 70 ? "text-green-500" : score >= 50 ? "text-amber-500" : "text-red-400";
  const scoreLabel = score >= 80 ? "Strong Match" : score >= 60 ? "Good Match" : score >= 40 ? "Moderate Match" : "Weak Match";

  return (
    <div className="glass-card border-l-4 border-l-accent overflow-hidden">
      <button
        onClick={() => setExpanded(prev => !prev)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/30 transition-colors"
      >
        <div className="flex items-center gap-3">
          <BarChart3 className="h-5 w-5 text-accent" />
          <div className="text-left">
            <p className="text-sm font-semibold text-foreground">Voice Match Analysis</p>
            <p className="text-xs text-muted-foreground">{match.passes_run} refinement passes · Profile: {match.profile_stage?.replace(/_/g, " ")} ({match.profile_confidence}%)</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className={`text-2xl font-bold ${scoreColor}`}>{score}%</p>
            <p className={`text-[10px] ${scoreColor}`}>{scoreLabel}</p>
          </div>
          <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`} />
        </div>
      </button>

      {expanded && (
        <div className="px-5 pb-5 space-y-4 border-t border-border/30 pt-4">
          {/* Score Breakdown */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Voice Match", value: match.voice_match },
              { label: "Spoken Quality", value: match.spoken_quality },
              { label: "Pacing & Waves", value: match.pacing },
              { label: "Authenticity", value: match.authenticity },
            ].map(({ label, value }) => (
              <div key={label} className="text-center bg-muted/20 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-1">{label}</p>
                <p className={`text-xl font-bold ${(value || 0) >= 70 ? "text-green-500" : (value || 0) >= 50 ? "text-amber-500" : "text-red-400"}`}>{value || "?"}%</p>
              </div>
            ))}
          </div>

          {/* Traits Applied */}
          {match.traits_applied?.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-accent uppercase tracking-wider mb-2">Traits Successfully Applied</h4>
              <div className="flex flex-wrap gap-1.5">
                {match.traits_applied.map((t, i) => (
                  <span key={i} className="text-xs bg-green-500/10 text-green-500 px-2.5 py-1 rounded-full flex items-center gap-1">
                    <Check className="h-3 w-3" /> {t}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Theological Burdens */}
          {match.theological_burdens_used?.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-accent uppercase tracking-wider mb-2">Theological Emphasis Used</h4>
              <div className="flex flex-wrap gap-1.5">
                {match.theological_burdens_used.map((b, i) => (
                  <span key={i} className="text-xs bg-accent/10 text-accent px-2.5 py-1 rounded-full">{b}</span>
                ))}
              </div>
            </div>
          )}

          {/* Strengths */}
          {match.strengths?.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-green-500 uppercase tracking-wider mb-2">Strengths</h4>
              <ul className="space-y-1">
                {match.strengths.map((s, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                    <Check className="h-3 w-3 text-green-500 mt-0.5 shrink-0" /> {s}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Weaknesses */}
          {match.weaknesses?.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-amber-500 uppercase tracking-wider mb-2">Areas for Improvement</h4>
              <ul className="space-y-1">
                {match.weaknesses.map((w, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                    <AlertTriangle className="h-3 w-3 text-amber-500 mt-0.5 shrink-0" /> {w}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Non-native phrases found */}
          {match.non_native_found?.length > 0 && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
              <h4 className="text-xs font-semibold text-destructive uppercase tracking-wider mb-2">Phrases Flagged as Non-Native</h4>
              <div className="flex flex-wrap gap-1.5">
                {match.non_native_found.map((p, i) => (
                  <span key={i} className="text-xs bg-destructive/10 text-destructive px-2.5 py-1 rounded-full line-through">"{p}"</span>
                ))}
              </div>
            </div>
          )}

          {/* Traits Missing */}
          {match.traits_missing?.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Traits Not Yet Applied (need more data)</h4>
              <div className="flex flex-wrap gap-1.5">
                {match.traits_missing.map((t, i) => (
                  <span key={i} className="text-xs bg-muted/30 text-muted-foreground px-2.5 py-1 rounded-full">{t}</span>
                ))}
              </div>
            </div>
          )}

          <p className="text-[10px] text-muted-foreground text-center pt-2 border-t border-border/30">
            {match.verified_phrases_available} verified phrases available · {match.passes_run} generation passes · Profile: {match.profile_confidence}% confidence
          </p>
        </div>
      )}
    </div>
  );
}

/* Legacy outline for old sermons */
function LegacyOutlineView({ sermon }: { sermon: GeneratedSermon }) {
  return (
    <div className="space-y-4">
      {sermon.bigIdea && (
        <div className="glass-card p-5">
          <h3 className="font-display text-sm font-semibold text-accent uppercase tracking-wider mb-2">Central Burden</h3>
          <p className="text-foreground text-lg font-medium italic">"{sermon.bigIdea}"</p>
        </div>
      )}
      {sermon.hook && (
        <SectionCard label="Opening" Icon={SECTION_ICONS.scripture}>
          <p className="text-foreground leading-relaxed">{sermon.hook}</p>
        </SectionCard>
      )}
      {sermon.points?.map((pt, i) => (
        <SectionCard key={i} label={pt.title} Icon={SECTION_ICONS.revelation}>
          <p className="text-muted-foreground text-sm mb-2">{pt.sub}</p>
          <div className="flex flex-wrap gap-1.5">
            <span className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{pt.scripture}</span>
          </div>
        </SectionCard>
      ))}
      {sermon.application && (
        <SectionCard label="Application" Icon={SECTION_ICONS.application}>
          <p className="text-foreground leading-relaxed">{sermon.application}</p>
        </SectionCard>
      )}
      {sermon.closing && (
        <SectionCard label="Closing & Altar Call" Icon={SECTION_ICONS.altar}>
          <p className="text-foreground leading-relaxed">{sermon.closing}</p>
        </SectionCard>
      )}
    </div>
  );
}

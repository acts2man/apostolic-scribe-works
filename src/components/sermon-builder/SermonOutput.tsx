import { useState, useRef, useCallback, useEffect } from "react";
import { RefreshCw, Save, Sparkles, Eye, List, Loader2, Mic, Cross, ChevronDown, Monitor } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { toast } from "sonner";
import type { GeneratedSermon } from "@/hooks/useSermonGeneration";
import { useSermons } from "@/hooks/useSermons";
import { useAuth } from "@/contexts/AuthContext";
import SermonStatusBadge from "./SermonStatusBadge";
import VersionHistory from "./VersionHistory";
import PreachingMode from "./PreachingMode";
import SermonEditor from "./editor/SermonEditor";

interface Props {
  sermon: GeneratedSermon;
  onBack: () => void;
  onEnhance: (section: string, content: string) => Promise<string>;
  useVoice: boolean;
  sermonMeta?: { topic?: string; scripture?: string; audience?: string; tone?: string; goal?: string };
  sermonId?: string | null;
}

function sermonToHTML(sermon: GeneratedSermon): string {
  const parts: string[] = [];
  parts.push(`<h1>${sermon.titles?.[0] || "Untitled Sermon"}</h1>`);
  parts.push(`<p><em>"${sermon.bigIdea}"</em></p>`);
  parts.push(`<h2>Opening</h2>`);
  parts.push(`<p>${sermon.hook}</p>`);
  sermon.points.forEach((pt, i) => {
    parts.push(`<h2>${pt.title}</h2>`);
    parts.push(`<p>${pt.sub}</p>`);
    parts.push(`<p><em>— ${pt.scripture}${pt.supportingScriptures?.length ? "; " + pt.supportingScriptures.join("; ") : ""}</em></p>`);
  });
  if (sermon.illustrations?.length) {
    parts.push(`<h2>Illustrations</h2>`);
    sermon.illustrations.forEach(ill => parts.push(`<p>${ill}</p>`));
  }
  parts.push(`<h2>Application</h2>`);
  parts.push(`<p>${sermon.application}</p>`);
  if (sermon.apostolicInsight) {
    parts.push(`<h2>Apostolic Insight</h2>`);
    sermon.apostolicInsight.doctrinalConnections.forEach(c => parts.push(`<p>• ${c}</p>`));
    parts.push(`<p><em>${sermon.apostolicInsight.preachingDirection}</em></p>`);
  }
  parts.push(`<h2>Closing & Altar Call</h2>`);
  parts.push(`<p>${sermon.closing}</p>`);
  return parts.join("\n");
}

export default function SermonOutput({ sermon, onBack, onEnhance, useVoice, sermonMeta, sermonId }: Props) {
  const [viewMode, setViewMode] = useState<"outline" | "manuscript">("outline");
  const [localSermon, setLocalSermon] = useState<GeneratedSermon>(sermon);
  const [manuscriptHTML, setManuscriptHTML] = useState(() => sermonToHTML(sermon));
  const [isSaving, setIsSaving] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(sermonId || null);
  const [currentStatus, setCurrentStatus] = useState("idea");
  const [showPreaching, setShowPreaching] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const autosaveRef = useRef<ReturnType<typeof setTimeout>>();
  const { user } = useAuth();
  const { saveSermon, updateSermon } = useSermons();

  // Autosave when manuscript changes
  const handleManuscriptChange = useCallback((html: string) => {
    setManuscriptHTML(html);
    if (autosaveRef.current) clearTimeout(autosaveRef.current);
    autosaveRef.current = setTimeout(() => {
      if (savedId && user) {
        updateSermon.mutateAsync({
          id: savedId,
          content: { ...localSermon, _manuscriptHTML: html } as any,
        }).then(() => setLastSaved(new Date())).catch(() => {});
      }
    }, 3000);
  }, [savedId, user, localSermon, updateSermon]);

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
      if (savedId) {
        await updateSermon.mutateAsync({ id: savedId, content: contentToSave, status: currentStatus });
      } else {
        const result = await saveSermon.mutateAsync({
          title: localSermon.titles?.[0] || "Untitled Sermon",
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

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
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
            onClick={() => setViewMode("manuscript")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === "manuscript" ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Eye className="h-3 w-3 inline mr-1" />Manuscript Editor
          </button>
        </div>
      </div>

      {viewMode === "outline" ? (
        <OutlineView sermon={localSermon} />
      ) : (
        <SermonEditor
          content={manuscriptHTML}
          onChange={handleManuscriptChange}
          onEnhanceSelection={handleEnhanceSelection}
          placeholder="Start writing your sermon..."
        />
      )}

      <VersionHistory
        sermonId={savedId || undefined}
        currentContent={localSermon}
        onRestore={handleRestoreVersion}
      />
    </div>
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

function OutlineView({ sermon }: { sermon: GeneratedSermon }) {
  return (
    <Tabs defaultValue="outline" className="w-full">
      <TabsList className="w-full justify-start bg-muted/50">
        <TabsTrigger value="outline">Full Outline</TabsTrigger>
        <TabsTrigger value="titles">Titles</TabsTrigger>
        <TabsTrigger value="apostolic">Apostolic Insight</TabsTrigger>
        <TabsTrigger value="illustrations">Illustrations</TabsTrigger>
        <TabsTrigger value="closing">Closing & Altar</TabsTrigger>
      </TabsList>

      <TabsContent value="outline" className="space-y-4 mt-4">
        <div className="glass-card p-5">
          <h3 className="font-display text-sm font-semibold text-accent uppercase tracking-wider mb-2">Central Burden</h3>
          <p className="text-foreground text-lg font-medium italic">"{sermon.bigIdea}"</p>
        </div>
        <Collapsible defaultOpen>
          <div className="glass-card p-5">
            <CollapsibleTrigger className="flex items-center justify-between w-full">
              <h3 className="font-display text-sm font-semibold text-accent uppercase tracking-wider">Opening Hook</h3>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <p className="text-foreground leading-relaxed mt-2">{sermon.hook}</p>
            </CollapsibleContent>
          </div>
        </Collapsible>
        {sermon.points.map((pt, i) => (
          <Collapsible key={i} defaultOpen>
            <div className="glass-card p-5">
              <CollapsibleTrigger className="flex items-center justify-between w-full">
                <h3 className="font-display text-lg font-semibold text-foreground">{pt.title}</h3>
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              </CollapsibleTrigger>
              <CollapsibleContent>
                <p className="text-muted-foreground text-sm mb-2 mt-2">{pt.sub}</p>
                <div className="flex flex-wrap gap-1.5">
                  <span className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{pt.scripture}</span>
                  {pt.supportingScriptures?.map((s, j) => (
                    <span key={j} className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{s}</span>
                  ))}
                </div>
              </CollapsibleContent>
            </div>
          </Collapsible>
        ))}
        <div className="glass-card p-5">
          <h3 className="font-display text-sm font-semibold text-accent uppercase tracking-wider mb-2">Application</h3>
          <p className="text-foreground leading-relaxed">{sermon.application}</p>
        </div>
        <ApostolicInsightSection insight={sermon.apostolicInsight} />
      </TabsContent>

      <TabsContent value="titles" className="mt-4">
        <div className="glass-card p-5 space-y-3">
          <h3 className="font-display text-sm font-semibold text-accent uppercase tracking-wider mb-3">Title Ideas</h3>
          {sermon.titles.map((t, i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
              <span className="text-accent font-bold">{i + 1}.</span>
              <span className="text-foreground font-medium">{t}</span>
            </div>
          ))}
        </div>
      </TabsContent>

      <TabsContent value="apostolic" className="mt-4">
        <ApostolicInsightSection insight={sermon.apostolicInsight} />
        {!sermon.apostolicInsight && (
          <div className="glass-card p-5 text-center text-muted-foreground text-sm">
            Apostolic insight will appear here once a sermon is generated.
          </div>
        )}
      </TabsContent>

      <TabsContent value="illustrations" className="mt-4">
        <div className="glass-card p-5 space-y-4">
          <h3 className="font-display text-sm font-semibold text-accent uppercase tracking-wider mb-3">Illustrations</h3>
          {sermon.illustrations.map((ill, i) => (
            <div key={i} className="border-l-2 border-accent/30 pl-4">
              <p className="text-foreground leading-relaxed text-sm">{ill}</p>
            </div>
          ))}
        </div>
      </TabsContent>

      <TabsContent value="closing" className="mt-4">
        <div className="glass-card p-5">
          <h3 className="font-display text-sm font-semibold text-accent uppercase tracking-wider mb-3">Closing & Altar Call</h3>
          <p className="text-foreground leading-relaxed">{sermon.closing}</p>
        </div>
      </TabsContent>
    </Tabs>
  );
}

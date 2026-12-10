import { useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, Cross, Compass, ScrollText, Library, Loader2 } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { sampleDoctrinalInsights, type DoctrinalInsight } from "@/data/apostolicDoctrine";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";

interface Props {
  initialQuery?: string;
  compact?: boolean;
}

export default function DoctrineInsightPanel({ initialQuery = "", compact = false }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [insight, setInsight] = useState<DoctrinalInsight | null>(null);
  const [loading, setLoading] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    interpretation: true,
    themes: false,
    scriptures: false,
    angles: false,
  });

  const toggle = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleSearch = async () => {
    if (!query.trim()) return;

    // Check local sample data first
    const local = sampleDoctrinalInsights.find(
      (i) => i.topic.toLowerCase() === query.trim().toLowerCase()
    );
    if (local) {
      setInsight(local);
      setOpenSections({ interpretation: true, themes: false, scriptures: false, angles: false });
      return;
    }

    // Call backend for dynamic insight
    setLoading(true);
    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-sermon`;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ action: "apostolic-insight", prompt: query }),
      });

      if (!resp.ok) {
        const err = await resp.json();
        throw new Error(err.error || "Failed to get insight");
      }

      // Parse streaming response
      const reader = resp.body!.getReader();
      const decoder = new TextDecoder();
      let result = "";
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) result += content;
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }

      let clean = result.trim();
      if (clean.startsWith("```")) {
        clean = clean.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
      }
      const parsed = JSON.parse(clean) as DoctrinalInsight;
      parsed.id = `dynamic-${Date.now()}`;
      setInsight(parsed);
      setOpenSections({ interpretation: true, themes: false, scriptures: false, angles: false });
    } catch (e: any) {
      toast.error(displayError(e, "Could not retrieve doctrinal insight"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`space-y-4 ${compact ? "" : "glass-card p-5"}`}>
      {!compact && (
        <div className="flex items-center gap-2 mb-2">
          <Cross className="h-5 w-5 text-accent" />
          <h3 className="font-display text-lg font-semibold text-foreground">Apostolic Doctrine Assistant</h3>
        </div>
      )}

      <div className="flex gap-2">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Enter a topic, scripture, or question..."
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          className="flex-1"
        />
        <Button
          onClick={handleSearch}
          disabled={loading || !query.trim()}
          className="bg-accent text-accent-foreground hover:bg-accent/90 shrink-0"
          size="sm"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Compass className="h-4 w-4" />}
          <span className="ml-1.5 hidden sm:inline">Explore</span>
        </Button>
      </div>

      {insight && (
        <div className="space-y-3 animate-fade-in">
          <h4 className="font-display text-xl font-bold text-foreground">{insight.topic}</h4>

          {/* Apostolic Interpretation */}
          <Collapsible open={openSections.interpretation} onOpenChange={() => toggle("interpretation")}>
            <div className="border border-border rounded-lg overflow-hidden">
              <CollapsibleTrigger className="flex items-center justify-between w-full p-3 hover:bg-muted/30 transition-colors">
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <BookOpen className="h-4 w-4 text-accent" /> Apostolic Interpretation
                </span>
                {openSections.interpretation ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="px-3 pb-3">
                  <p className="text-sm text-foreground leading-relaxed">{insight.apostolicInterpretation}</p>
                </div>
              </CollapsibleContent>
            </div>
          </Collapsible>

          {/* Doctrinal Themes */}
          <Collapsible open={openSections.themes} onOpenChange={() => toggle("themes")}>
            <div className="border border-border rounded-lg overflow-hidden">
              <CollapsibleTrigger className="flex items-center justify-between w-full p-3 hover:bg-muted/30 transition-colors">
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Cross className="h-4 w-4 text-accent" /> Doctrinal Themes
                </span>
                {openSections.themes ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="px-3 pb-3 flex flex-wrap gap-2">
                  {insight.doctrinalThemes.map((theme) => (
                    <span key={theme} className="text-xs bg-accent/10 text-accent px-2.5 py-1 rounded-full font-medium">
                      {theme}
                    </span>
                  ))}
                </div>
              </CollapsibleContent>
            </div>
          </Collapsible>

          {/* Supporting Scriptures */}
          <Collapsible open={openSections.scriptures} onOpenChange={() => toggle("scriptures")}>
            <div className="border border-border rounded-lg overflow-hidden">
              <CollapsibleTrigger className="flex items-center justify-between w-full p-3 hover:bg-muted/30 transition-colors">
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <ScrollText className="h-4 w-4 text-accent" /> Supporting Scriptures
                </span>
                {openSections.scriptures ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="px-3 pb-3 space-y-2">
                  {insight.supportingScriptures.map((s, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <span className="text-xs font-semibold text-accent bg-accent/10 px-2 py-0.5 rounded-full shrink-0 mt-0.5">
                        {s.reference}
                      </span>
                      <span className="text-sm text-muted-foreground">{s.connection}</span>
                    </div>
                  ))}
                </div>
              </CollapsibleContent>
            </div>
          </Collapsible>

          {/* Preaching Angles */}
          <Collapsible open={openSections.angles} onOpenChange={() => toggle("angles")}>
            <div className="border border-border rounded-lg overflow-hidden">
              <CollapsibleTrigger className="flex items-center justify-between w-full p-3 hover:bg-muted/30 transition-colors">
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Compass className="h-4 w-4 text-accent" /> Preaching Angles
                </span>
                {openSections.angles ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="px-3 pb-3 space-y-2">
                  {insight.preachingAngles.map((angle, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <span className="text-accent font-bold text-sm mt-0.5">→</span>
                      <span className="text-sm text-foreground">{angle}</span>
                    </div>
                  ))}
                </div>
              </CollapsibleContent>
            </div>
          </Collapsible>

          {/* Related Resources */}
          {insight.relatedResources && insight.relatedResources.length > 0 && (
            <div className="flex items-center gap-2 pt-1">
              <Library className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Related:</span>
              {insight.relatedResources.map((r) => (
                <span key={r} className="text-xs text-accent underline cursor-pointer hover:text-accent/80">{r}</span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

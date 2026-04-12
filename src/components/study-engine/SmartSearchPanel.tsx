import { useState } from "react";
import { Search, Loader2, BookOpen, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { StudyMode } from "@/hooks/useStudyEngine";

interface SmartSearchResult {
  query_understood?: string;
  relevant_scriptures?: { reference: string; text: string; relevance: string }[];
  explanation?: string;
  suggested_studies?: { title: string; description: string; study_mode: string; input: string }[];
}

interface SmartSearchPanelProps {
  onNavigateRef: (ref: string) => void;
  onStartStudy: (input: string, mode: StudyMode) => void;
}

export default function SmartSearchPanel({ onNavigateRef, onStartStudy }: SmartSearchPanelProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SmartSearchResult | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setIsSearching(true);
    setResults(null);
    try {
      const { data, error } = await supabase.functions.invoke("study-engine", {
        body: { action: "smart-search", input: query.trim() },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setResults(data.results);
    } catch {
      setResults(null);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search input */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/40" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleSearch()}
            placeholder="Ask anything... e.g. 'What does the Bible say about faith?'"
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-border/60 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50 placeholder:text-muted-foreground/40"
          />
        </div>
        <Button onClick={handleSearch} disabled={isSearching || !query.trim()} className="rounded-xl bg-accent hover:bg-accent/90 text-accent-foreground h-11 px-5">
          {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
        </Button>
      </div>

      {/* Results */}
      {results && (
        <div className="space-y-5 animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
          {/* Understanding */}
          {results.query_understood && (
            <p className="text-xs text-muted-foreground italic">{results.query_understood}</p>
          )}

          {/* Explanation */}
          {results.explanation && (
            <div className="bg-card border border-border/50 rounded-2xl p-5">
              <p className="text-sm text-foreground/85 leading-relaxed whitespace-pre-wrap">{results.explanation}</p>
            </div>
          )}

          {/* Scriptures */}
          {results.relevant_scriptures?.length ? (
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground/50 font-medium">Relevant Scriptures</p>
              {results.relevant_scriptures.map((s, i) => (
                <button
                  key={i}
                  onClick={() => onNavigateRef(s.reference)}
                  className="w-full text-left p-3.5 rounded-xl border border-border/40 bg-card hover:border-accent/30 transition-all"
                >
                  <span className="text-xs font-semibold text-accent">{s.reference}</span>
                  {s.text && <p className="text-xs text-foreground/70 mt-1 italic line-clamp-2">"{s.text}"</p>}
                  {s.relevance && <p className="text-xs text-muted-foreground mt-1">{s.relevance}</p>}
                </button>
              ))}
            </div>
          ) : null}

          {/* Suggested Studies */}
          {results.suggested_studies?.length ? (
            <div className="space-y-2">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground/50 font-medium">Suggested Studies</p>
              {results.suggested_studies.map((s, i) => (
                <button
                  key={i}
                  onClick={() => onStartStudy(s.input, s.study_mode as StudyMode)}
                  className="w-full text-left p-3.5 rounded-xl border border-border/40 bg-card hover:border-accent/30 transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground group-hover:text-accent transition-colors">{s.title}</span>
                    <ArrowRight className="h-3 w-3 text-muted-foreground/30 group-hover:text-accent transition-colors" />
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{s.description}</p>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
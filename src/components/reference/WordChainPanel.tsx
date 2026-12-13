/**
 * Verse Reference panel — extracted from pages/StudyTools.tsx, which had grown
 * to 1,894 lines with every panel inline. The markup is unchanged; it moved so
 * the reference desk can be mounted somewhere other than its own page.
 * See docs/STUDY-FOLD-IN-PLAN.md (P2).
 */
import { AlertTriangle, Compass, GitBranch, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { WordChainPayload } from "./types";
import { PanelCard, PanelLoading, SectionHeading } from "./shared";



export function WordChainPanel({
  loading, error, data, onNavigateVerse,
}: {
  loading: boolean;
  error: string | null;
  data: WordChainPayload | null;
  onNavigateVerse: (ref: string) => void;
}) {
  if (loading && !data) {
    return <PanelCard><PanelLoading label="Tracing word through Scripture…" /></PanelCard>;
  }
  if (error) {
    return (
      <PanelCard>
        <div className="flex items-start gap-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      </PanelCard>
    );
  }
  if (!data) {
    return <PanelCard><PanelLoading label="Preparing word chain…" /></PanelCard>;
  }

  const w = data.word ?? { english: "" };
  const occurrences = data.occurrences ?? [];

  return (
    <div className="space-y-4">
      {/* Header */}
      <PanelCard>
        <SectionHeading icon={<GitBranch className="h-3.5 w-3.5" />}>Word Chain</SectionHeading>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h3 className="font-serif text-2xl text-foreground">
              {w.english || "—"}
              {w.original && (
                <span className="ml-3 text-accent font-serif">{w.original}</span>
              )}
            </h3>
            {w.transliteration && (
              <div className="text-sm italic text-muted-foreground mt-1">
                {w.transliteration}
                {w.strongs_number && (
                  <span className="ml-3 font-mono not-italic text-accent/80">Strong's {w.strongs_number}</span>
                )}
              </div>
            )}
          </div>
          {typeof w.total_occurrences === "number" && w.total_occurrences > 0 && (
            <Badge variant="outline" className="text-xs border-accent/40 text-accent">
              {w.total_occurrences} occurrences in Scripture
            </Badge>
          )}
        </div>
      </PanelCard>

      {/* Timeline */}
      <PanelCard>
        <SectionHeading icon={<Compass className="h-3.5 w-3.5" />}>Canonical Timeline</SectionHeading>
        {occurrences.length === 0 ? (
          <p className="text-sm text-muted-foreground italic py-4">No occurrences returned.</p>
        ) : (
          <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-accent/30">
            {occurrences.map((occ, i) => (
              <div key={i} className="relative">
                <span className="absolute -left-[18px] top-1.5 h-3 w-3 rounded-full bg-accent ring-2 ring-background" />
                <div className="rounded-xl border border-border bg-card p-4 hover:border-accent/40 transition-all">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] uppercase tracking-wider border-accent/40 text-accent">
                        {occ.era}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => onNavigateVerse(occ.reference)}
                        className="text-sm font-semibold text-accent hover:underline"
                      >
                        {occ.reference}
                      </button>
                    </div>
                  </div>
                  {occ.verse_text_kjv && (
                    <p className="font-serif text-sm leading-relaxed text-foreground/90 mb-3 italic">
                      "{occ.verse_text_kjv}"
                    </p>
                  )}
                  {occ.usage_here && (
                    <div className="mb-2">
                      <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                        Usage here
                      </div>
                      <p className="text-sm text-foreground/80 leading-relaxed">{occ.usage_here}</p>
                    </div>
                  )}
                  {occ.adds_to_meaning && (
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                        Adds to meaning
                      </div>
                      <p className="text-sm text-foreground/80 leading-relaxed">{occ.adds_to_meaning}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </PanelCard>

      {/* Full Picture */}
      {data.full_picture && (
        <PanelCard>
          <SectionHeading icon={<Sparkles className="h-3.5 w-3.5" />}>Full Picture</SectionHeading>
          <div className="space-y-4">
            {data.full_picture.across_usages && (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                  Across all usages
                </div>
                <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                  {data.full_picture.across_usages}
                </p>
              </div>
            )}
            {data.full_picture.theological_significance && (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                  Theological significance
                </div>
                <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                  {data.full_picture.theological_significance}
                </p>
              </div>
            )}
            {data.full_picture.changes_how_you_read_origin && (
              <div className="rounded-lg border border-accent/30 bg-accent/[0.04] p-4">
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                  Changes how you read the original verse
                </div>
                <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                  {data.full_picture.changes_how_you_read_origin}
                </p>
              </div>
            )}
          </div>
        </PanelCard>
      )}
    </div>
  );
}

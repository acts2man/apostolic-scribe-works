/**
 * Verse Reference panel — extracted from pages/StudyTools.tsx, which had grown
 * to 1,894 lines with every panel inline. The markup is unchanged; it moved so
 * the reference desk can be mounted somewhere other than its own page.
 * See docs/STUDY-FOLD-IN-PLAN.md (P2).
 */
import { AlertTriangle, BookOpen, Languages, Scale, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { TranslationComparePayload } from "./types";
import { PanelCard, PanelLoading, SectionHeading } from "./shared";



export function TranslationsPanel({
  loading, error, data,
}: {
  loading: boolean;
  error: string | null;
  data: TranslationComparePayload | null;
}) {
  if (loading && !data) {
    return <PanelCard><PanelLoading label="Comparing translations…" /></PanelCard>;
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
    return <PanelCard><PanelLoading label="Preparing translation comparison…" /></PanelCard>;
  }

  const comparisons = data.comparisons ?? [];
  const diffs = data.word_differences ?? [];

  return (
    <div className="space-y-4">
      {/* Primary KJV — featured */}
      <PanelCard>
        <SectionHeading icon={<BookOpen className="h-3.5 w-3.5" />}>Primary Text</SectionHeading>
        <div className="rounded-xl border border-accent/30 bg-accent/[0.04] p-5">
          <div className="text-[10px] uppercase tracking-[0.2em] text-accent font-semibold mb-2">
            {data.primary?.label || "King James Version (1611)"}
          </div>
          <p className="font-serif text-xl leading-relaxed text-foreground italic">
            "{data.primary?.text || ""}"
          </p>
        </div>
      </PanelCard>

      {/* Comparison translations */}
      {comparisons.length > 0 && (
        <PanelCard>
          <SectionHeading icon={<Scale className="h-3.5 w-3.5" />}>Comparison Translations</SectionHeading>
          <div className="space-y-3">
            {comparisons.map((c, i) => (
              <div
                key={i}
                className="rounded-lg border border-border bg-card p-4 hover:border-accent/30 transition-all"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold text-foreground/80">{c.label}</span>
                  {c.abbreviation && (
                    <Badge variant="outline" className="text-[10px] border-accent/30 text-accent">
                      {c.abbreviation}
                    </Badge>
                  )}
                </div>
                <p className="font-serif text-base leading-relaxed text-foreground/85">
                  {c.text}
                </p>
              </div>
            ))}
          </div>
        </PanelCard>
      )}

      {/* Word difference analysis */}
      {diffs.length > 0 && (
        <PanelCard>
          <SectionHeading icon={<Languages className="h-3.5 w-3.5" />}>Word Difference Analysis</SectionHeading>
          <div className="space-y-3">
            {diffs.map((d, i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-baseline gap-2 mb-3">
                  <span className="font-serif text-lg text-foreground">{d.kjv_word}</span>
                  <Badge variant="outline" className="text-[10px] border-accent/40 text-accent">KJV</Badge>
                  {d.original_word && (
                    <span className="ml-2 font-serif text-base text-accent">
                      {d.original_word}
                      {d.original_transliteration && (
                        <span className="ml-2 text-xs italic text-muted-foreground">
                          {d.original_transliteration}
                        </span>
                      )}
                    </span>
                  )}
                </div>

                {d.other_renderings?.length > 0 && (
                  <div className="space-y-1.5 mb-3 pl-3 border-l-2 border-border">
                    {d.other_renderings.map((r, j) => (
                      <div key={j} className="flex items-baseline gap-2 text-sm">
                        <span className="text-[10px] font-mono uppercase text-muted-foreground tracking-wider w-12 shrink-0">
                          {r.translation}
                        </span>
                        <span className="text-foreground/80">{r.rendering}</span>
                      </div>
                    ))}
                  </div>
                )}

                {d.explanation && (
                  <div className="mb-2">
                    <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                      More accurate to original{d.more_accurate ? `: ${d.more_accurate}` : ""}
                    </div>
                    <p className="text-sm text-foreground/85 leading-relaxed">{d.explanation}</p>
                  </div>
                )}

                {d.doctrinal_impact && d.doctrinal_impact.trim() && (
                  <div className="mt-2 rounded border border-accent/30 bg-accent/[0.04] p-3">
                    <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                      Doctrinal impact
                    </div>
                    <p className="text-sm text-foreground/85 leading-relaxed">{d.doctrinal_impact}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </PanelCard>
      )}

      {/* Verdict */}
      {data.verdict && (
        <PanelCard>
          <SectionHeading icon={<Sparkles className="h-3.5 w-3.5" />}>Translation Verdict</SectionHeading>
          <div className="space-y-4">
            {data.verdict.best_preserves_meaning && (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                  Best preserves the original meaning
                </div>
                <p className="text-foreground leading-relaxed">{data.verdict.best_preserves_meaning}</p>
              </div>
            )}
            {data.verdict.weakens_doctrine && data.verdict.weakens_doctrine.trim() && (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                  Translations that may weaken doctrine
                </div>
                <p className="text-foreground/85 leading-relaxed">{data.verdict.weakens_doctrine}</p>
              </div>
            )}
            {data.verdict.why_kjv_preferred && (
              <div className="rounded-lg border border-accent/30 bg-accent/[0.04] p-4">
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                  Why KJV remains preferred
                </div>
                <p className="text-foreground leading-relaxed">{data.verdict.why_kjv_preferred}</p>
              </div>
            )}
          </div>
        </PanelCard>
      )}
    </div>
  );
}

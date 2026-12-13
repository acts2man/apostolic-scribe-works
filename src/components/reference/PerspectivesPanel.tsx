/**
 * Verse Reference panel — extracted from pages/StudyTools.tsx, which had grown
 * to 1,894 lines with every panel inline. The markup is unchanged; it moved so
 * the reference desk can be mounted somewhere other than its own page.
 * See docs/STUDY-FOLD-IN-PLAN.md (P2).
 */
import { AlertTriangle, BookOpen, Compass, ScrollText, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { PerspectivesPayload } from "./types";
import { PanelCard, PanelLoading, SectionHeading } from "./shared";



export function PerspectivesPanel({
  loading, error, data,
}: {
  loading: boolean;
  error: string | null;
  data: PerspectivesPayload | null;
}) {
  if (loading && !data) {
    return <PanelCard><PanelLoading label="Gathering historical perspectives…" /></PanelCard>;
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
    return <PanelCard><PanelLoading label="Preparing perspectives…" /></PanelCard>;
  }

  const hist = data.historical_church;
  const ref = data.reformation;
  const evan = data.evangelical_protestant;
  const apo = data.apostolic_analysis;

  return (
    <div className="space-y-4">
      {/* Historical Church */}
      {hist && (hist.summary || hist.fathers?.length) && (
        <PanelCard>
          <SectionHeading icon={<ScrollText className="h-3.5 w-3.5" />}>
            Historical Church Understanding
          </SectionHeading>
          {hist.summary && (
            <p className="text-foreground leading-relaxed mb-4">{hist.summary}</p>
          )}
          {hist.fathers?.length ? (
            <div className="space-y-3">
              {hist.fathers.map((f, i) => (
                <div key={i} className="rounded-lg border border-border bg-muted/20 p-4">
                  <div className="flex items-baseline justify-between gap-2 mb-1.5 flex-wrap">
                    <span className="font-serif text-base text-foreground">{f.name}</span>
                    {f.century && (
                      <Badge variant="outline" className="text-[10px] border-accent/40 text-accent">
                        {f.century}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-foreground/85 leading-relaxed">{f.view}</p>
                </div>
              ))}
            </div>
          ) : null}
        </PanelCard>
      )}

      {/* Reformation */}
      {ref && (ref.summary || ref.points?.length) && (
        <PanelCard>
          <SectionHeading icon={<BookOpen className="h-3.5 w-3.5" />}>
            Reformation Perspective
          </SectionHeading>
          {ref.summary && (
            <p className="text-foreground leading-relaxed mb-3">{ref.summary}</p>
          )}
          {ref.points?.length ? (
            <ul className="space-y-2 list-disc list-outside pl-5 marker:text-accent">
              {ref.points.map((p, i) => (
                <li key={i} className="text-foreground/90 leading-relaxed pl-1">{p}</li>
              ))}
            </ul>
          ) : null}
        </PanelCard>
      )}

      {/* Evangelical / Protestant */}
      {evan && (evan.summary || evan.agreements?.length || evan.differences_from_apostolic?.length) && (
        <PanelCard>
          <SectionHeading icon={<Compass className="h-3.5 w-3.5" />}>
            Evangelical / Protestant Perspective
          </SectionHeading>
          {evan.summary && (
            <p className="text-foreground leading-relaxed mb-4">{evan.summary}</p>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            {evan.agreements?.length ? (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-2">
                  Where they agree
                </div>
                <ul className="space-y-1.5 list-disc list-outside pl-5 marker:text-accent/60">
                  {evan.agreements.map((a, i) => (
                    <li key={i} className="text-sm text-foreground/85 leading-relaxed pl-1">{a}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {evan.differences_from_apostolic?.length ? (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-2">
                  Where they differ
                </div>
                <ul className="space-y-1.5 list-disc list-outside pl-5 marker:text-accent/60">
                  {evan.differences_from_apostolic.map((d, i) => (
                    <li key={i} className="text-sm text-foreground/85 leading-relaxed pl-1">{d}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </PanelCard>
      )}

      {/* Apostolic Analysis — primary, highlighted */}
      {apo && (
        <div className="rounded-2xl border-2 border-accent/40 bg-gradient-to-br from-accent/[0.08] via-accent/[0.04] to-transparent p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-accent font-bold mb-4">
            <Sparkles className="h-4 w-4" />
            Apostolic / Oneness Analysis
          </div>

          {apo.interpretation && (
            <p className="font-serif text-base leading-relaxed text-foreground mb-5">
              {apo.interpretation}
            </p>
          )}

          {apo.consistency && (
            <div className="grid gap-3 sm:grid-cols-2 mb-5">
              {apo.consistency.original_language && (
                <ConsistencyCell label="Original language" text={apo.consistency.original_language} />
              )}
              {apo.consistency.historical_context && (
                <ConsistencyCell label="Historical context" text={apo.consistency.historical_context} />
              )}
              {apo.consistency.progressive_revelation && (
                <ConsistencyCell label="Progressive revelation" text={apo.consistency.progressive_revelation} />
              )}
              {apo.consistency.full_counsel && (
                <ConsistencyCell label="Full counsel of Scripture" text={apo.consistency.full_counsel} />
              )}
            </div>
          )}

          {apo.what_others_miss && (
            <div className="rounded-lg border border-accent/30 bg-background/60 p-4">
              <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                What other perspectives miss
              </div>
              <p className="text-sm text-foreground/90 leading-relaxed">{apo.what_others_miss}</p>
            </div>
          )}
        </div>
      )}

      {/* Formation Question */}
      {data.formation_question && (
        <PanelCard>
          <SectionHeading icon={<Compass className="h-3.5 w-3.5" />}>
            Formation Question
          </SectionHeading>
          <p className="font-serif text-lg italic leading-relaxed text-foreground">
            "{data.formation_question}"
          </p>
        </PanelCard>
      )}
    </div>
  );
}

function ConsistencyCell({ label, text }: { label: string; text: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
        {label}
      </div>
      <p className="text-sm text-foreground/85 leading-relaxed">{text}</p>
    </div>
  );
}

/**
 * Verse Reference panel — extracted from pages/StudyTools.tsx, which had grown
 * to 1,894 lines with every panel inline. The markup is unchanged; it moved so
 * the reference desk can be mounted somewhere other than its own page.
 * See docs/STUDY-FOLD-IN-PLAN.md (P2).
 */
import { AlertTriangle, BookOpen, Compass, ScrollText, Sparkles } from "lucide-react";
import type { DoctrineTimelineEntry, DoctrineTimelinePayload } from "./types";
import { PanelCard, PanelLoading, SectionHeading } from "./shared";



export function DoctrineTimelinePanel({
  loading, error, data, onNavigateVerse,
}: {
  loading: boolean;
  error: string | null;
  data: DoctrineTimelinePayload | null;
  onNavigateVerse: (ref: string) => void;
}) {
  if (loading && !data) {
    return <PanelCard><PanelLoading label="Tracing doctrine through Scripture…" /></PanelCard>;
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
    return <PanelCard><PanelLoading label="Preparing doctrine timeline…" /></PanelCard>;
  }

  const ot = data.ot_foundation ?? [];
  const dev = data.progressive_development ?? [];
  const nt = data.nt_fulfillment ?? [];

  return (
    <div className="space-y-4">
      {/* Doctrine identified */}
      <PanelCard>
        <SectionHeading icon={<ScrollText className="h-3.5 w-3.5" />}>Doctrine Identified</SectionHeading>
        <p className="font-serif text-lg leading-relaxed text-foreground">
          {data.doctrine_identified || "—"}
        </p>
      </PanelCard>

      {/* OT Foundation */}
      {ot.length > 0 && (
        <PanelCard>
          <SectionHeading icon={<BookOpen className="h-3.5 w-3.5" />}>Old Testament Foundation</SectionHeading>
          <DoctrineTimelineSection
            entries={ot}
            noteLabel="Establishes"
            noteKey="establishes"
            onNavigateVerse={onNavigateVerse}
          />
        </PanelCard>
      )}

      {/* Progressive Development */}
      {dev.length > 0 && (
        <PanelCard>
          <SectionHeading icon={<Compass className="h-3.5 w-3.5" />}>Progressive Development</SectionHeading>
          <DoctrineTimelineSection
            entries={dev}
            noteLabel="Develops"
            noteKey="develops"
            onNavigateVerse={onNavigateVerse}
          />
        </PanelCard>
      )}

      {/* NT Fulfillment */}
      {nt.length > 0 && (
        <PanelCard>
          <SectionHeading icon={<Sparkles className="h-3.5 w-3.5" />}>New Testament Fulfillment</SectionHeading>
          <DoctrineTimelineSection
            entries={nt}
            noteLabel="Fulfills"
            noteKey="fulfills"
            onNavigateVerse={onNavigateVerse}
          />
        </PanelCard>
      )}

      {/* Formation implication */}
      {data.formation_implication && (
        <PanelCard>
          <SectionHeading icon={<Compass className="h-3.5 w-3.5" />}>Formation Implication</SectionHeading>
          <p className="text-foreground leading-relaxed whitespace-pre-wrap">
            {data.formation_implication}
          </p>
        </PanelCard>
      )}

      {/* Apostolic significance */}
      {data.apostolic_significance && data.apostolic_significance.trim() && (
        <PanelCard>
          <SectionHeading icon={<Sparkles className="h-3.5 w-3.5" />}>Apostolic Significance</SectionHeading>
          <div className="rounded-lg border border-accent/30 bg-accent/[0.04] p-4">
            <p className="text-foreground leading-relaxed whitespace-pre-wrap">
              {data.apostolic_significance}
            </p>
          </div>
        </PanelCard>
      )}
    </div>
  );
}

function DoctrineTimelineSection({
  entries, noteLabel, noteKey, onNavigateVerse,
}: {
  entries: DoctrineTimelineEntry[];
  noteLabel: string;
  noteKey: "establishes" | "develops" | "fulfills";
  onNavigateVerse: (ref: string) => void;
}) {
  return (
    <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-accent/30">
      {entries.map((e, i) => (
        <div key={i} className="relative">
          <span className="absolute -left-[18px] top-1.5 h-3 w-3 rounded-full bg-accent ring-2 ring-background" />
          <div className="rounded-xl border border-border bg-card p-4 hover:border-accent/40 transition-all">
            <button
              type="button"
              onClick={() => onNavigateVerse(e.reference)}
              className="text-sm font-semibold text-accent hover:underline mb-2"
            >
              {e.reference}
            </button>
            {e.verse_text_kjv && (
              <p className="font-serif text-sm leading-relaxed text-foreground/90 mb-3 italic rounded bg-muted/30 px-3 py-2">
                "{e.verse_text_kjv}"
              </p>
            )}
            {e[noteKey] && (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                  {noteLabel}
                </div>
                <p className="text-sm text-foreground/80 leading-relaxed">{e[noteKey]}</p>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

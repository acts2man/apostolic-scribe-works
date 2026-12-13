/**
 * Verse Reference panel — extracted from pages/StudyTools.tsx, which had grown
 * to 1,894 lines with every panel inline. The markup is unchanged; it moved so
 * the reference desk can be mounted somewhere other than its own page.
 * See docs/STUDY-FOLD-IN-PLAN.md (P2).
 */
import { AlertTriangle, BookOpen, Compass, Sparkles } from "lucide-react";
import type { DoctrinalPayload } from "./types";
import { PanelCard, PanelLoading, SectionHeading } from "./shared";



export function DoctrinalPanel({
  loading, error, data,
}: {
  loading: boolean;
  error: string | null;
  data: DoctrinalPayload | null;
}) {
  if (loading && !data) {
    return <PanelCard><PanelLoading label="Building doctrinal study…" /></PanelCard>;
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
    return <PanelCard><PanelLoading label="Preparing study…" /></PanelCard>;
  }
  return (
    <div className="space-y-4">
      <PanelCard>
        <SectionHeading icon={<Sparkles className="h-3.5 w-3.5" />}>Doctrinal Insight</SectionHeading>
        <p className="whitespace-pre-wrap leading-relaxed text-foreground">{data.doctrinal_insight}</p>
      </PanelCard>
      <PanelCard>
        <SectionHeading icon={<BookOpen className="h-3.5 w-3.5" />}>Theological Meaning</SectionHeading>
        <p className="whitespace-pre-wrap leading-relaxed text-foreground">{data.theological_meaning}</p>
      </PanelCard>
      <PanelCard>
        <SectionHeading icon={<Compass className="h-3.5 w-3.5" />}>Preaching Points</SectionHeading>
        <ol className="space-y-3 list-decimal list-outside pl-5 marker:text-accent marker:font-semibold">
          {data.preaching_points.map((p, i) => (
            <li key={i} className="text-foreground leading-relaxed pl-1">{p}</li>
          ))}
        </ol>
      </PanelCard>
      {data.commentary && (
        <PanelCard>
          <SectionHeading icon={<BookOpen className="h-3.5 w-3.5" />}>Commentary</SectionHeading>
          <p className="whitespace-pre-wrap leading-relaxed text-foreground">{data.commentary}</p>
        </PanelCard>
      )}
    </div>
  );
}

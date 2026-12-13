/**
 * Verse Reference panel — extracted from pages/StudyTools.tsx, which had grown
 * to 1,894 lines with every panel inline. The markup is unchanged; it moved so
 * the reference desk can be mounted somewhere other than its own page.
 * See docs/STUDY-FOLD-IN-PLAN.md (P2).
 */
import { Loader2 } from "lucide-react";

export function PanelCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
      {children}
    </div>
  );
}

export function PanelLoading({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <Loader2 className="h-6 w-6 text-accent animate-spin" />
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

export function SectionHeading({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-accent font-semibold mb-3">
      {icon}
      {children}
    </div>
  );
}

/** "ROMANS_1_16" -> "ROMANS 1:16". */
export const niceRef = (id: string) => id.replace(/_/g, " ").replace(/ (\d+) (\d+)$/, " $1:$2");

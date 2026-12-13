/**
 * What every Verse Reference panel shares: how it waits, how it fails, and the
 * small label over a part of a panel. The desk carries the design's `mx` class
 * on its own root, so these read the same on the Verse Reference page and in the
 * sheet the Bible Reader opens.
 */
import { AlertTriangle, Loader2 } from "lucide-react";

/** A panel's body. The design sets panels open on the page, not in boxes. */
export function PanelCard({ children }: { children: React.ReactNode }) {
  return <div className="mos-ref-block">{children}</div>;
}

export function PanelLoading({ label }: { label: string }) {
  return (
    <div className="mos-e-wait">
      <Loader2 className="animate-spin" />
      <span>{label}</span>
    </div>
  );
}

export function PanelError({ children }: { children: React.ReactNode }) {
  return (
    <div className="mos-e-bad" role="alert">
      <AlertTriangle />
      <div>{children}</div>
    </div>
  );
}

/** The label over one part of a panel. `icon` is accepted and no longer drawn. */
export function SectionHeading({ children }: { icon?: React.ReactNode; children: React.ReactNode }) {
  return <p className="mx-label mos-e-sub">{children}</p>;
}

/** "ROMANS_1_16" -> "ROMANS 1:16". */
export const niceRef = (id: string) => id.replace(/_/g, " ").replace(/ (\d+) (\d+)$/, " $1:$2");

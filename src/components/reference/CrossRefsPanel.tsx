/**
 * Verse Reference panel — lifted out of pages/StudyTools.tsx (P2b). The markup
 * is the page's, unchanged; it takes props now instead of reading page state,
 * so the panel can be mounted wherever a verse is on screen.
 * See docs/STUDY-FOLD-IN-PLAN.md.
 */
import { ArrowRight, Link2 } from "lucide-react";
import { PanelCard, SectionHeading, niceRef } from "./shared";

interface Props {
  verseRef: string;
  crossRefs: { target_verse: string; text?: string }[];
  onOpenVerse: (ref: string) => void;
}

export function CrossRefsPanel({ verseRef, crossRefs, onOpenVerse }: Props) {
  return (
                <PanelCard>
                  <SectionHeading icon={<Link2 className="h-3.5 w-3.5" />}>
                    Cross References for {verseRef}
                  </SectionHeading>
                  {crossRefs.length === 0 ? (
                    <p className="text-sm text-muted-foreground italic py-4">
                      No cross references loaded for this verse yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {crossRefs.map((xr) => {
                        const ref = niceRef(xr.target_verse);
                        return (
                          <button
                            key={xr.target_verse}
                            onClick={() => onOpenVerse(ref)}
                            className="w-full text-left rounded-lg border border-border bg-card hover:bg-accent/5 hover:border-accent/40 px-4 py-3 transition-all group"
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-xs font-semibold text-accent">{ref}</span>
                              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            {xr.text ? (
                              <p className="text-sm text-foreground/80 leading-relaxed group-hover:text-foreground">
                                {xr.text}
                              </p>
                            ) : (
                              <p className="text-xs italic text-muted-foreground">Verse text not loaded yet — tap to open.</p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </PanelCard>
  );
}

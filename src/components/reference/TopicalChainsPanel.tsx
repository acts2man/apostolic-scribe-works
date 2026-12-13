/**
 * Verse Reference panel — lifted out of pages/StudyTools.tsx (P2b). The markup
 * is the page's, unchanged; it takes props now instead of reading page state,
 * so the panel can be mounted wherever a verse is on screen.
 * See docs/STUDY-FOLD-IN-PLAN.md.
 */
import { AlertTriangle, Compass } from "lucide-react";
import type { InterlinearWord } from "@/hooks/useInterlinear";
import type { TopicalChainsPayload } from "./types";
import { PanelCard, PanelLoading, SectionHeading } from "./shared";

interface Props {
  verseRef: string;
  selectedWord: InterlinearWord | null;
  topical: TopicalChainsPayload | null;
  topicalLoading: boolean;
  topicalError: string | null;
  onOpenVerse: (ref: string) => void;
}

export function TopicalChainsPanel({
  verseRef, selectedWord, topical, topicalLoading, topicalError, onOpenVerse,
}: Props) {
  return (
                <PanelCard>
                  <SectionHeading icon={<Compass className="h-3.5 w-3.5" />}>
                    Topical Chains {selectedWord?.strongs_number ? `· ${selectedWord.english_word} (${selectedWord.strongs_number})` : `· ${verseRef}`}
                  </SectionHeading>
                  {topicalLoading && !topical ? (
                    <PanelLoading label="Mapping topical chains…" />
                  ) : topicalError ? (
                    <div className="flex items-start gap-3 text-sm text-destructive">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <div>{topicalError}</div>
                    </div>
                  ) : topical?.topical_chains?.length ? (
                    <div className="grid gap-3 md:grid-cols-2">
                      {topical.topical_chains.map((chain, i) => (
                        <div
                          key={i}
                          className="group relative rounded-xl border border-border bg-gradient-to-br from-muted/30 via-background to-muted/10 p-5 transition-all hover:border-accent/40 hover:shadow-lg hover:shadow-accent/5"
                        >
                          <div className="flex items-start gap-2 mb-2">
                            <span className="mt-1 text-accent">🔹</span>
                            <h4 className="font-serif text-base leading-snug text-foreground">{chain.theme}</h4>
                          </div>
                          <p className="text-sm text-muted-foreground leading-relaxed mb-4 pl-6">
                            {chain.summary}
                          </p>
                          <div className="space-y-1.5 pl-6 mb-3">
                            {chain.scriptures.map((s, j) => (
                              <div
                                key={j}
                                className="flex items-center gap-2 text-sm font-mono text-accent/90 hover:text-accent cursor-pointer transition-colors"
                                onClick={() => onOpenVerse(s)}
                              >
                                <span className="h-1 w-1 rounded-full bg-accent/60" />
                                {s}
                              </div>
                            ))}
                          </div>
                          {chain.progression_note && (
                            <div className="pl-6 pt-3 border-t border-border/50">
                              <p className="text-xs italic text-muted-foreground/80 leading-relaxed">
                                <span className="text-accent/70 not-italic font-medium">Progression: </span>
                                {chain.progression_note}
                              </p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <PanelLoading label="Building topical chains…" />
                  )}
                </PanelCard>
  );
}

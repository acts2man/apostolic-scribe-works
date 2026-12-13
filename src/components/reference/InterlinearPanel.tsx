/**
 * Verse Reference panel — lifted out of pages/StudyTools.tsx (P2b). The markup
 * is the page's, unchanged; it takes props now instead of reading page state,
 * so the panel can be mounted wherever a verse is on screen.
 * See docs/STUDY-FOLD-IN-PLAN.md.
 */
import { Cloud, Languages } from "lucide-react";
import { cn } from "@/lib/utils";
import type { InterlinearWord } from "@/hooks/useInterlinear";
import { PanelCard, SectionHeading } from "./shared";

interface Props {
  words: InterlinearWord[];
  isFromDatabase: boolean;
  selectedWord: InterlinearWord | null;
  onWordClick: (word: InterlinearWord) => void;
}

export function InterlinearPanel({ words, isFromDatabase, selectedWord, onWordClick }: Props) {
  return (
    <div className="space-y-4">
                {!isFromDatabase && (
                  <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/20 px-4 py-3">
                    <Cloud className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Interlinear and word study data is not yet available for this passage.
                      Doctrinal, commentary, and topical insights are still active below.
                    </p>
                  </div>
                )}
                <PanelCard>
                  <SectionHeading icon={<Languages className="h-3.5 w-3.5" />}>
                    Tap a word to open its study
                  </SectionHeading>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                    {words.map((w) => {
                      const isSelected = selectedWord?.position === w.position;
                      const hasStrongs = !!w.strongs_number;
                      return (
                        <button
                          key={w.position}
                          onClick={() => onWordClick(w)}
                          disabled={!hasStrongs && !isFromDatabase}
                          className={cn(
                            "group relative text-left rounded-xl border p-3 transition-all",
                            "bg-card hover:shadow-[var(--shadow-soft)]",
                            isSelected
                              ? "border-accent bg-accent/10 shadow-[var(--shadow-soft)]"
                              : hasStrongs
                                ? "border-border hover:border-accent/50 hover:bg-accent/[0.04]"
                                : "border-border/50 opacity-60 cursor-default",
                          )}
                        >
                          <div className="flex items-baseline justify-between gap-2 mb-1">
                            <span className="font-serif text-base text-foreground leading-tight">
                              {w.english_word}
                            </span>
                            {hasStrongs && (
                              <span className="text-[9px] font-mono text-accent/70 shrink-0">
                                {w.strongs_number}
                              </span>
                            )}
                          </div>
                          {w.greek_word && (
                            <div className="font-serif text-sm text-accent leading-tight">
                              {w.greek_word}
                            </div>
                          )}
                          {w.transliteration && (
                            <div className="text-[11px] italic text-muted-foreground mt-0.5">
                              {w.transliteration}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </PanelCard>
    </div>
  );
}

import { useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, Quote, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export interface KbProofEntry {
  id?: string;
  title: string;
  excerpt: string;
  tags?: string[];
  similarity?: number;
  /** Direct match | Strong match | Related guidance | Related entry */
  relevance?: string;
  /** Specific sentence from the model describing how this entry shaped the response. */
  applied?: string;
}

interface Props {
  entries: KbProofEntry[];
  /** When the system claimed nothing matched — show the honest "none used" state. */
  used: boolean;
}

/**
 * Premium "Proof of Retrieval" panel — collapsed by default.
 * Shows: entry title, short excerpt, how it was applied, and a relevance signal.
 * Honest "no entries matched" state when retrieval came up empty.
 */
export default function KbProofPanel({ entries, used }: Props) {
  const [open, setOpen] = useState(false);

  // No proof at all — nothing to show.
  if (!used && entries.length === 0) {
    return (
      <div className="not-prose mb-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted/25 border border-border/30 text-[10px] text-muted-foreground">
        <BookOpen className="h-3 w-3 shrink-0 opacity-60" />
        <span>I answered from current session context — no knowledge base entry matched.</span>
      </div>
    );
  }

  if (entries.length === 0) return null;

  const titles = entries.map(e => e.title).filter(Boolean);
  const summaryTitle = titles.length === 1
    ? titles[0]
    : `${titles[0]}${titles.length > 1 ? ` + ${titles.length - 1} more` : ""}`;

  return (
    <div className="not-prose mb-3 rounded-lg border border-accent/25 bg-gradient-to-br from-accent/[0.06] to-accent/[0.02] overflow-hidden">
      {/* Collapsed header — clickable */}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-accent/[0.04] transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-5 w-5 rounded-md bg-accent/15 flex items-center justify-center shrink-0">
            <BookOpen className="h-3 w-3 text-accent" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-semibold text-accent uppercase tracking-wider leading-tight">
              Knowledge Applied
            </div>
            <div className="text-[11px] text-foreground/80 truncate">{summaryTitle}</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[9px] text-muted-foreground/70 font-medium hidden sm:inline">
            {entries.length} {entries.length === 1 ? "entry" : "entries"}
          </span>
          {open ? (
            <ChevronUp className="h-3.5 w-3.5 text-muted-foreground/70" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground/70" />
          )}
        </div>
      </button>

      {/* Expanded body */}
      {open && (
        <div className="px-3 pb-3 pt-1 space-y-2.5 border-t border-accent/15 animate-in fade-in slide-in-from-top-1 duration-200">
          {entries.map((e, i) => (
            <div
              key={e.id || `${e.title}-${i}`}
              className="rounded-md bg-background/60 border border-border/30 p-2.5 space-y-1.5"
            >
              {/* Title + relevance */}
              <div className="flex items-start justify-between gap-2">
                <div className="text-[11.5px] font-semibold text-foreground leading-tight">
                  {e.title || "Untitled entry"}
                </div>
                {e.relevance && (
                  <span
                    className={cn(
                      "shrink-0 text-[9px] px-1.5 py-0.5 rounded-full font-medium uppercase tracking-wider",
                      e.relevance === "Direct match" && "bg-accent/20 text-accent",
                      e.relevance === "Strong match" && "bg-accent/12 text-accent/90",
                      (e.relevance === "Related guidance" || e.relevance === "Related entry") &&
                        "bg-muted/40 text-muted-foreground"
                    )}
                  >
                    {e.relevance}
                  </span>
                )}
              </div>

              {/* Excerpt */}
              {e.excerpt && (
                <div className="flex items-start gap-1.5 text-[11px] text-foreground/75 italic leading-snug">
                  <Quote className="h-2.5 w-2.5 mt-1 shrink-0 text-accent/50" />
                  <span>{e.excerpt}</span>
                </div>
              )}

              {/* How it was applied */}
              {e.applied && (
                <div className="flex items-start gap-1.5 text-[11px] text-foreground/85 leading-snug pt-0.5">
                  <Sparkles className="h-2.5 w-2.5 mt-[3px] shrink-0 text-accent/70" />
                  <span>
                    <span className="text-accent/80 font-medium">How it shaped this:</span>{" "}
                    {e.applied}
                  </span>
                </div>
              )}

              {/* Tags */}
              {e.tags && e.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {e.tags.map(t => (
                    <span
                      key={t}
                      className="text-[9px] px-1.5 py-0.5 rounded bg-muted/30 text-muted-foreground"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

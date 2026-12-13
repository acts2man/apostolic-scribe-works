import { ChevronRight, Clock } from "lucide-react";
import { ReaderSheet } from "./ReaderSheet";

export interface ReadingHistoryEntry { book: string; chapter: number; ts: number; }

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entries: ReadingHistoryEntry[];
  /** The chapter that is open, so it can read "now". */
  book: string;
  chapter: number;
  onPick: (entry: ReadingHistoryEntry) => void;
}

/** When a chapter was last opened, in the words a person would use. */
function when(ts: number) {
  const d = new Date(ts), now = new Date();
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return d.toLocaleDateString(undefined, { weekday: "long" });
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}) });
}

/** The chapters you have been in lately, newest first. */
export function ReadingHistorySheet({ open, onOpenChange, entries, book, chapter, onPick }: Props) {
  return (
    <ReaderSheet open={open} onOpenChange={onOpenChange} label="History" eyebrow="History" title="Where you’ve been reading">
      {entries.length === 0 ? (
        <div className="mx-empty-s">No history yet</div>
      ) : (
        <div className="mos-reader-opts">
          {entries.map((h, i) => {
            const here = h.book === book && h.chapter === chapter;
            return (
              <button key={i} type="button" className="mx-opt" aria-current={here ? "true" : undefined} onClick={() => onPick(h)}>
                <span className="mx-k"><Clock /></span>
                <div>
                  <strong>{h.book} {h.chapter}</strong>
                  <small>{here ? "now" : when(h.ts)}</small>
                </div>
                <ChevronRight />
              </button>
            );
          })}
        </div>
      )}
    </ReaderSheet>
  );
}

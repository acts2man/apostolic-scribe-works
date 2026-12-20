import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { findRef } from "@/lib/scriptureRef";
import { Sheet } from "@/components/victory/wall/Sheet";

/**
 * A chapter of the KJV read inside Walk in Victory (owner, 2026-12-20). Opening a
 * suggested chapter (Job 31, Mark 4...) used to go to the Bible Reader, which left
 * the section, so the member had to find Victory again and re-enter the PIN. This
 * shows the chapter in a sheet over the page instead, read from `verses` (the same
 * text the Reader shows), with the chapters either side of it.
 */
export function VictoryReader({ label, onClose, onRead }: {
  label: string; onClose: () => void; onRead?: (chapter: string) => void;
}) {
  const start = findRef(label);
  const [book] = useState(start?.book ?? null);
  const [chapter, setChapter] = useState(start?.chapter ?? 1);
  const [verses, setVerses] = useState<{ verse: number; text: string }[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!book) { setVerses([]); return; }
    let live = true;
    setVerses(null); setFailed(false);
    supabase.from("verses").select("verse, text_kjv").eq("book", book).eq("chapter", chapter)
      .order("verse", { ascending: true }).limit(200)
      .then(({ data, error }) => {
        if (!live) return;
        if (error) { setFailed(true); setVerses([]); return; }
        setVerses((data ?? []).map((r: { verse: number; text_kjv: string }) => ({ verse: r.verse, text: r.text_kjv })));
      });
    return () => { live = false; };
  }, [book, chapter]);

  // Back to the top of the sheet when the chapter changes.
  useEffect(() => { document.querySelector(".vic-sheet.vic-reader")?.scrollTo({ top: 0 }); }, [chapter]);

  const title = book ? `${book} ${chapter}` : label;
  const empty = verses !== null && verses.length === 0;
  return (
    <Sheet label={title} eyebrow="The Word · KJV" title={title} onClose={onClose} className="vic-reader">
      <div className="wv wv-sheet-body">
        {verses === null ? (
          <p className="wv-small" style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14 }}><Loader2 size={16} className="animate-spin" /> Opening {title}…</p>
        ) : empty ? (
          <p className="wv-small" style={{ fontSize: 14 }}>{failed ? "The chapter could not be opened just now. Try again in a moment." : chapter > (start?.chapter ?? 1) ? `That is the end of ${book}.` : `${title} could not be found.`}</p>
        ) : (
          <div className="wv-chapter">
            {verses.map((v) => <p key={v.verse}><sup>{v.verse}</sup>{v.text}</p>)}
          </div>
        )}
        <div className="wv-chapter-nav">
          <button type="button" className="wv-btn ghost sm" disabled={!book || chapter <= 1} onClick={() => setChapter((c) => c - 1)}>
            <ChevronLeft /> {book} {chapter - 1 || ""}
          </button>
          <button type="button" className="wv-btn ghost sm" disabled={!book || empty} onClick={() => setChapter((c) => c + 1)}>
            {book} {chapter + 1} <ChevronRight />
          </button>
        </div>
        {onRead && !empty && verses !== null && (
          <div className="wv-sheet-foot">
            <button type="button" className="wv-btn" onClick={() => { onRead(title); onClose(); }}>I read {title}</button>
          </div>
        )}
      </div>
    </Sheet>
  );
}

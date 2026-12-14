/**
 * The Reader's looked-up tools: the bar a tapped verse raises, and the sheets for
 * search, cross-references, the word concordance and what you have saved.
 * Everything here is read from the reference tables (src/services/bibleTools.ts)
 * or from your own highlights and bookmarks — nothing is generated.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Bookmark, BookmarkCheck, Copy, Link2, Loader2, Search, StickyNote, Trash2, X } from "lucide-react";
import { ReaderSheet } from "./ReaderSheet";
import { HIGHLIGHT_COLORS, loadSaved, removeSaved, type HighlightColor, type SavedMark } from "@/hooks/useBibleMarks";
import { concordance, crossReferences, refOf, searchScripture, versesText, type ConcordanceVerse, type RefVerse } from "@/services/bibleTools";

const COLOR_NAME: Record<HighlightColor, string> = { gold: "Gold", green: "Green", blue: "Blue", rose: "Rose", violet: "Violet" };

/* ───── The bar a tapped verse raises ───── */

export function VerseActionBar({ label, color, bookmarked, refs, onColor, onBookmark, onRefs, onNote, onCopy, onClose }: {
  label: string;
  color?: HighlightColor;
  bookmarked: boolean;
  refs?: number;
  onColor: (c: HighlightColor | null) => void;
  onBookmark: () => void;
  onRefs: () => void;
  onNote: () => void;
  onCopy: () => void;
  onClose: () => void;
}) {
  return (
    <div className="mos-vbar-wrap">
      <div className="mos-vbar" role="toolbar" aria-label={`Actions for ${label}`}>
        <span className="mos-vbar-ref">{label}</span>
        <div className="mos-vbar-dots" role="group" aria-label="Highlight">
          {HIGHLIGHT_COLORS.map((c) => (
            <button key={c} type="button" data-hl={c} aria-pressed={color === c} aria-label={`${COLOR_NAME[c]} highlight`} title={COLOR_NAME[c]}
              onClick={() => onColor(color === c ? null : c)} />
          ))}
          {color && <button type="button" className="mos-vbar-clear" aria-label="Clear highlight" title="Clear highlight" onClick={() => onColor(null)}><X /></button>}
        </div>
        <span className="mos-vbar-sep" />
        <button type="button" onClick={onBookmark} aria-pressed={bookmarked} title={bookmarked ? "Remove bookmark" : "Bookmark"}>
          {bookmarked ? <BookmarkCheck /> : <Bookmark />}<span>{bookmarked ? "Saved" : "Save"}</span>
        </button>
        <button type="button" onClick={onRefs} title="Cross-references">
          <Link2 /><span>Refs{refs ? ` · ${refs}` : ""}</span>
        </button>
        <button type="button" onClick={onNote} title="Add to notes"><StickyNote /><span>Note</span></button>
        <button type="button" onClick={onCopy} title="Copy"><Copy /><span>Copy</span></button>
        <button type="button" className="mos-vbar-x" onClick={onClose} aria-label="Close"><X /></button>
      </div>
    </div>
  );
}

/* ───── One verse in a list: the place, then the words ───── */

function VerseRow({ v, onPick, marks, aside }: { v: RefVerse; onPick: (v: RefVerse) => void; marks?: string[]; aside?: ReactNode }) {
  return (
    <div className="mos-vrow">
      <button type="button" className="mos-vrow-go" onClick={() => onPick(v)}>
        <span className="mos-vrow-ref">{refOf(v)}</span>
        <span className="mos-vrow-text">{marks && marks.length ? mark(v.text, marks) : v.text}</span>
      </button>
      {aside}
    </div>
  );
}

/** Wraps the given words (or a phrase) wherever they occur, whole words only. */
function mark(text: string, words: string[]): ReactNode {
  const clean = [...new Set(words.map((w) => w.trim()).filter(Boolean))];
  if (!clean.length) return text;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  const re = new RegExp(`(?<![\\p{L}])(${clean.map(esc).join("|")})(?![\\p{L}])`, "giu");
  const out: ReactNode[] = []; let at = 0; let m: RegExpExecArray | null; let k = 0;
  while ((m = re.exec(text))) { if (m.index > at) out.push(text.slice(at, m.index)); out.push(<mark key={k++}>{m[0]}</mark>); at = m.index + m[0].length; }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

function State({ busy, error, empty, children }: { busy?: boolean; error?: string | null; empty?: string | null; children?: ReactNode }) {
  if (busy) return <div className="mos-tool-state"><Loader2 className="mos-reader-spin" /> Looking it up…</div>;
  if (error) return <div className="mos-tool-state">{error}</div>;
  if (empty) return <div className="mos-tool-state">{empty}</div>;
  return <>{children}</>;
}

/* ───── Cross-references for one verse ───── */

export function CrossRefsSheet({ reference, onOpenChange, onPick }: { reference: string | null; onOpenChange: (o: boolean) => void; onPick: (v: RefVerse) => void }) {
  const [rows, setRows] = useState<RefVerse[]>([]); const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!reference) return;
    let live = true; setBusy(true); setError(null); setRows([]);
    crossReferences(reference).then((r) => live && setRows(r)).catch(() => live && setError("Could not load the cross-references.")).finally(() => live && setBusy(false));
    return () => { live = false; };
  }, [reference]);
  return (
    <ReaderSheet open={!!reference} onOpenChange={onOpenChange} label={`Cross-references for ${reference ?? ""}`} eyebrow="Cross-references" title={reference ?? ""} className="mos-tool-sheet">
      <p className="mos-tool-sub">{busy ? "" : `${rows.length} ${rows.length === 1 ? "place" : "places"} where Scripture speaks to this verse, in Bible order.`}</p>
      <State busy={busy} error={error} empty={!busy && rows.length === 0 ? "No cross-references are listed for this verse." : null}>
        <div className="mos-vlist">{rows.map((v) => <VerseRow key={refOf(v)} v={v} onPick={onPick} />)}</div>
      </State>
    </ReaderSheet>
  );
}

/* ───── Search the KJV ───── */

export function SearchSheet({ open, onOpenChange, onPick }: { open: boolean; onOpenChange: (o: boolean) => void; onPick: (v: RefVerse) => void }) {
  const [q, setQ] = useState(""); const [ran, setRan] = useState("");
  const [rows, setRows] = useState<RefVerse[]>([]); const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) window.setTimeout(() => input.current?.focus(), 120); }, [open]);
  const run = async () => {
    const query = q.trim(); if (query.length < 2) return;
    setBusy(true); setError(null); setRan(query);
    try { const r = await searchScripture(query); setRows(r.rows); setTotal(r.total); }
    catch { setError("Search did not go through. Try again."); setRows([]); setTotal(0); }
    finally { setBusy(false); }
  };
  return (
    <ReaderSheet open={open} onOpenChange={onOpenChange} label="Search the Bible" eyebrow="Search · KJV" title="Find a word or a phrase" className="mos-tool-sheet">
      <form className="mx-ask" onSubmit={(e) => { e.preventDefault(); void run(); }}>
        <input ref={input} className="mx-field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="born again, mercy, the Word was" aria-label="Words to find" autoComplete="off" enterKeyHint="search" />
        <button type="submit" className="mx-btn" disabled={q.trim().length < 2}><Search /> Find</button>
      </form>
      {ran && !busy && !error && (
        <p className="mos-tool-sub">{total === 0 ? `No verse has “${ran}”.` : `${total.toLocaleString()} ${total === 1 ? "verse" : "verses"} with “${ran}”${total > rows.length ? ` — the first ${rows.length} shown` : ""}.`}</p>
      )}
      {!ran && !busy && <p className="mos-tool-sub">Whole words, any order of case. Several words find them as a phrase.</p>}
      <State busy={busy} error={error}>
        <div className="mos-vlist">{rows.map((v) => <VerseRow key={refOf(v)} v={v} onPick={onPick} marks={[ran]} />)}</div>
      </State>
    </ReaderSheet>
  );
}

/* ───── Every verse with this original word ───── */

export function ConcordanceSheet({ word, onOpenChange, onPick }: { word: { strongs: string; original?: string | null; english?: string } | null; onOpenChange: (o: boolean) => void; onPick: (v: RefVerse) => void }) {
  const [rows, setRows] = useState<ConcordanceVerse[]>([]); const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!word) return;
    let live = true; setBusy(true); setError(null); setRows([]);
    concordance(word.strongs).then((r) => { if (live) { setRows(r.rows); setTotal(r.total); } })
      .catch(() => live && setError("Could not load the concordance.")).finally(() => live && setBusy(false));
    return () => { live = false; };
  }, [word]);
  const lang = word?.strongs.startsWith("H") ? "Hebrew" : "Greek";
  // How the KJV renders it, most common first.
  const renderings = useMemo(() => {
    const n = new Map<string, number>();
    for (const r of rows) for (const m of r.matched) { const k = m.toLowerCase(); if (k) n.set(k, (n.get(k) ?? 0) + 1); }
    return [...n.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [rows]);
  return (
    <ReaderSheet open={!!word} onOpenChange={onOpenChange} label={`Every verse with ${word?.strongs ?? ""}`} className="mos-tool-sheet"
      head={word && (
        <div>
          <p className="mx-label">{lang} · Strong’s {word.strongs} · Concordance</p>
          <h3 className="mos-conc-word" lang={lang === "Hebrew" ? "he" : "el"}>{word.original || word.strongs}</h3>
        </div>
      )}>
      {!busy && !error && (
        <>
          <p className="mos-tool-sub">{`${total} ${total === 1 ? "verse" : "verses"} where this ${lang} word stands behind the English.`}</p>
          {renderings.length > 0 && (
            <div className="mos-conc-keys" aria-label="How the King James renders it">
              {renderings.map(([w, n]) => <span key={w}>{w} <b>{n}</b></span>)}
            </div>
          )}
        </>
      )}
      <State busy={busy} error={error} empty={!busy && rows.length === 0 ? "No verses found." : null}>
        <div className="mos-vlist">{rows.map((v) => <VerseRow key={refOf(v)} v={v} onPick={onPick} marks={v.matched} />)}</div>
      </State>
    </ReaderSheet>
  );
}

/* ───── What you have saved ───── */

export function SavedSheet({ open, onOpenChange, userId, onPick }: { open: boolean; onOpenChange: (o: boolean) => void; userId?: string; onPick: (v: RefVerse) => void }) {
  const [tab, setTab] = useState<"bookmarks" | "highlights">("bookmarks");
  const [data, setData] = useState<{ bookmarks: SavedMark[]; highlights: SavedMark[] }>({ bookmarks: [], highlights: [] });
  const [text, setText] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!open || !userId) return;
    let live = true; setBusy(true); setError(null);
    loadSaved(userId)
      .then(async (d) => { if (!live) return; setData(d); const t = await versesText([...d.bookmarks, ...d.highlights].map(refOf)); if (live) setText(t); })
      .catch(() => live && setError("Could not load what you have saved."))
      .finally(() => live && setBusy(false));
    return () => { live = false; };
  }, [open, userId]);
  const list = data[tab];
  const remove = async (m: SavedMark) => {
    if (!userId) return;
    setData((d) => ({ ...d, [tab]: d[tab].filter((x) => refOf(x) !== refOf(m)) }));
    try { await removeSaved(userId, tab, m); } catch { setError("Could not remove it. Open Saved again to see where things stand."); }
  };
  return (
    <ReaderSheet open={open} onOpenChange={onOpenChange} label="Saved" eyebrow="Saved" title="Your bookmarks and highlights" className="mos-tool-sheet">
      <div className="mx-seg" role="group" aria-label="Show">
        <button type="button" aria-pressed={tab === "bookmarks"} onClick={() => setTab("bookmarks")}><Bookmark /> Bookmarks · {data.bookmarks.length}</button>
        <button type="button" aria-pressed={tab === "highlights"} onClick={() => setTab("highlights")}><span className="mos-dot" data-hl="gold" /> Highlights · {data.highlights.length}</button>
      </div>
      {!userId ? <div className="mos-tool-state">Sign in to keep bookmarks and highlights.</div> : (
        <State busy={busy} error={error} empty={!busy && list.length === 0 ? (tab === "bookmarks" ? "Nothing bookmarked yet. Tap a verse, then Save." : "Nothing highlighted yet. Tap a verse and pick a colour.") : null}>
          <div className="mos-vlist">
            {list.map((m) => (
              <VerseRow key={refOf(m)} v={{ ...m, text: text[refOf(m)] ?? "" }} onPick={onPick}
                aside={(
                  <span className="mos-vrow-aside">
                    {m.color && <span className="mos-dot" data-hl={m.color} title={COLOR_NAME[m.color]} />}
                    <button type="button" aria-label={`Remove ${refOf(m)}`} title="Remove" onClick={() => void remove(m)}><Trash2 /></button>
                  </span>
                )} />
            ))}
          </div>
        </State>
      )}
    </ReaderSheet>
  );
}

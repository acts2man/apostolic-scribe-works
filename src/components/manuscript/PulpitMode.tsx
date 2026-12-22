import { safeHtml } from "@/lib/safeHtml";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ALargeSmall, Captions, ChevronDown, ChevronUp, Mic, Square, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useVoiceFollow } from "@/hooks/useVoiceFollow";
import "@/styles/app/preach.css";

type PulpitTheme = "midnight" | "sepia";

/** How long a manual scroll suppresses auto-scroll before voice-follow may resume. */
const SETTLE_MS = 1500;

interface PulpitModeProps {
  /** The current manuscript, captured from the editor via editor.getHTML(). */
  html: string;
  onClose: () => void;
}

/**
 * PulpitMode — a full-screen voice-follow teleprompter overlay.
 *
 * Renders the manuscript read-only and keeps the word being spoken on the
 * reading line. It never advances on its own during silence (multi-word run
 * match + silence gate in the engine). Scroll or skip anywhere and voice
 * re-locks wherever you land — a manual scroll just suppresses auto-scroll for a
 * settle window and re-anchors the search to the viewport; following resumes on
 * its own when a run locks. Tap-a-word-to-jump and ▲▼ nudges are always there.
 */
export default function PulpitMode({ html, onClose }: PulpitModeProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const spansRef = useRef<HTMLElement[]>([]);
  const activeRef = useRef(-1);
  // Auto-scroll is suppressed until this timestamp (set on any manual scroll).
  const settleUntilRef = useRef(0);

  // The "line being spoken": words are grouped into sentences so a whole line can be
  // lit. Purely for painting — the engine still works word by word.
  const lineOfRef = useRef<number[]>([]);                       // word index → line index
  const linesRef = useRef<{ start: number; end: number; heading: boolean }[]>([]);
  const litLineRef = useRef(-1);

  const [words, setWords] = useState<string[]>([]);
  const [captionVisible, setCaptionVisible] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement | null>(null);
  const settingsBtnRef = useRef<HTMLButtonElement | null>(null);

  // ── Settings (React state only — no persistence) ──
  const [readingSize, setReadingSize] = useState(() =>
    typeof window !== "undefined" && window.innerWidth < 640 ? 30 : 40);
  const [lineSpacing, setLineSpacing] = useState(1.9);
  const [theme, setTheme] = useState<PulpitTheme>("midnight");
  const [mirror, setMirror] = useState(false);
  const [lookahead, setLookahead] = useState(12); // sensitivity: 6–28 words
  const [holdSec, setHoldSec] = useState(1.6);     // hold delay: 0.6–4s
  const [chunkSec, setChunkSec] = useState(1.5);   // capture window: 1–4s
  // Lead offset: where the spoken word is pinned (fraction from the top). Below
  // 0.5 pins it ABOVE the 50% reading band so the preacher reads slightly ahead
  // of the (lagging) highlight. Tunable per preacher / network lag.
  const [leadOffset, setLeadOffset] = useState(0.40);

  const leadOffsetRef = useRef(0.40);
  useEffect(() => { leadOffsetRef.current = leadOffset; }, [leadOffset]);

  // Stable close handler (stops the mic) that always sees the latest props.
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  /* ── Which line is lit for a given word ──
   * Normally the sentence the word sits in. A heading is a label, not something to
   * read from, so while the cursor rests on one the next line of text is the one lit. */
  const lineToLight = useCallback((wordIndex: number): number => {
    const lines = linesRef.current;
    let li = lineOfRef.current[wordIndex] ?? -1;
    if (li < 0) return -1;
    if (lines[li]?.heading) {
      let next = li + 1;
      while (next < lines.length && lines[next].heading) next++;
      if (next < lines.length) li = next;
    }
    return li;
  }, []);

  /* ── Put the word being spoken on the reading line ── */
  const scrollToWord = useCallback((i: number, behavior: ScrollBehavior = "smooth") => {
    const cont = scrollRef.current;
    const spans = spansRef.current;
    if (!cont || !spans[i]) return;
    // On a heading, hold the line of text that follows it instead (see lineToLight).
    const own = lineOfRef.current[i] ?? -1;
    const lit = lineToLight(i);
    const el = lit !== own && linesRef.current[lit] ? spans[linesRef.current[lit].start] : spans[i];
    if (!el) return;
    const contRect = cont.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    // The reading line sits at the lead offset (default just above the middle) so the
    // preacher reads ahead of the lagging highlight; the word's line of type hangs
    // directly beneath it, as in the design.
    const target = contRect.top + contRect.height * leadOffsetRef.current;
    const lineBox = parseFloat(getComputedStyle(el).lineHeight) || elRect.height;
    const lineTop = elRect.top + elRect.height / 2 - lineBox / 2;
    const delta = lineTop - target;
    if (Math.abs(delta) < 1) return;
    cont.scrollBy({ top: delta, behavior });
  }, [lineToLight]);

  /* ── Paint word states imperatively (the reading body is raw HTML, not React) ── */
  const paintActive = useCallback((next: number) => {
    const spans = spansRef.current;
    const prev = activeRef.current;
    if (next === prev || spans.length === 0) return;
    const lo = Math.max(0, Math.min(prev === -1 ? next : prev, next));
    const hi = Math.min(spans.length - 1, Math.max(prev, next));
    for (let i = lo; i <= hi; i++) {
      const el = spans[i];
      if (!el) continue;
      el.classList.toggle("is-spoken", i < next);
      el.classList.toggle("is-active", i === next);
    }
    activeRef.current = next;

    // Light the line that word belongs to.
    const lit = lineToLight(next);
    const was = litLineRef.current;
    if (lit !== was) {
      const lines = linesRef.current;
      if (lines[was]) for (let i = lines[was].start; i <= lines[was].end; i++) spans[i]?.classList.remove("is-line");
      if (lines[lit]) for (let i = lines[lit].start; i <= lines[lit].end; i++) spans[i]?.classList.add("is-line");
      litLineRef.current = lit;
    }
  }, [lineToLight]);

  /* ── Which manuscript words are on screen right now (for wide re-acquire) ──
   * Binary search over the (top-to-bottom monotonic) span list. */
  const getViewportRange = useCallback((): { start: number; end: number } | null => {
    const cont = scrollRef.current;
    const spans = spansRef.current;
    if (!cont || spans.length === 0) return null;
    const r = cont.getBoundingClientRect();
    const top = r.top, bottom = r.bottom;

    let lo = 0, hi = spans.length - 1, first = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (spans[mid].getBoundingClientRect().bottom >= top) { first = mid; hi = mid - 1; }
      else { lo = mid + 1; }
    }
    if (first === -1) return null;

    lo = 0; hi = spans.length - 1; let last = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (spans[mid].getBoundingClientRect().top <= bottom) { last = mid; lo = mid + 1; }
      else { hi = mid - 1; }
    }
    if (last === -1) return null;
    return { start: first, end: last };
  }, []);

  /* ── The engine reports which word is being spoken ── */
  const handleAdvance = useCallback((spokenIndex: number) => {
    paintActive(spokenIndex);
    // Honor the settle window: a recent manual scroll holds auto-scroll briefly.
    if (Date.now() >= settleUntilRef.current) scrollToWord(spokenIndex);
  }, [paintActive, scrollToWord]);

  const voice = useVoiceFollow(
    words,
    { lookahead, holdMs: Math.round(holdSec * 1000), chunkMs: Math.round(chunkSec * 1000) },
    handleAdvance,
    getViewportRange,
  );

  // Stable refs into the engine for the long-lived listeners below.
  const voiceReacquireRef = useRef(voice.reacquire);
  useEffect(() => { voiceReacquireRef.current = voice.reacquire; }, [voice.reacquire]);
  const stopRef = useRef(voice.stop);
  useEffect(() => { stopRef.current = voice.stop; }, [voice.stop]);

  const handleClose = useCallback(() => {
    stopRef.current();
    onCloseRef.current();
  }, []);

  // Any manual scroll: hold auto-scroll for a beat and re-anchor to the viewport.
  const markManualScroll = useCallback(() => {
    settleUntilRef.current = Date.now() + SETTLE_MS;
    voiceReacquireRef.current?.();
  }, []);

  /* ── Wrap every word of the manuscript in a <span data-i> ── */
  useLayoutEffect(() => {
    const container = contentRef.current;
    if (!container) return;
    container.innerHTML = safeHtml(html);

    const spans: HTMLElement[] = [];
    const wordList: string[] = [];

    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => {
        const parent = (node as Text).parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        const tag = parent.tagName;
        if (tag === "SCRIPT" || tag === "STYLE") return NodeFilter.FILTER_REJECT;
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    // Collect first, then mutate (don't change the tree mid-walk).
    const textNodes: Text[] = [];
    let n = walker.nextNode();
    while (n) { textNodes.push(n as Text); n = walker.nextNode(); }

    for (const textNode of textNodes) {
      const parts = textNode.nodeValue!.split(/(\s+)/);
      const frag = document.createDocumentFragment();
      for (const part of parts) {
        if (part === "") continue;
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(part));
        } else {
          const span = document.createElement("span");
          span.className = "mos-preach-w";
          span.setAttribute("data-i", String(spans.length));
          span.textContent = part;
          spans.push(span);
          wordList.push(part);
          frag.appendChild(span);
        }
      }
      textNode.parentNode?.replaceChild(frag, textNode);
    }

    // Group the words into lines (sentences) for the line highlight, and give each
    // sentence inside a paragraph its own line, as the design does. Formatting and the
    // manuscript's own blocks are left exactly as they are.
    const BLOCKS = "h1,h2,h3,h4,h5,h6,p,li,blockquote,td,th,pre";
    const lineOf: number[] = [];
    const lines: { start: number; end: number; heading: boolean }[] = [];
    let lineStart = 0;
    for (let i = 0; i < spans.length; i++) {
      const block = spans[i].closest(BLOCKS) ?? container;
      const nextBlock = i + 1 < spans.length ? (spans[i + 1].closest(BLOCKS) ?? container) : null;
      lineOf[i] = lines.length;
      const endsSentence = /[.!?]+[”’"')\]]*$/.test(wordList[i]);
      const endsBlock = nextBlock !== block;
      if (endsSentence || endsBlock) {
        lines.push({ start: lineStart, end: i, heading: /^H[1-6]$/.test(block.tagName) });
        lineStart = i + 1;
        if (endsSentence && !endsBlock) {
          const brk = document.createElement("span");
          brk.className = "mos-preach-brk";
          brk.setAttribute("aria-hidden", "true");
          spans[i].after(brk);
        }
      }
    }
    lineOfRef.current = lineOf;
    linesRef.current = lines;
    litLineRef.current = -1;

    spansRef.current = spans;
    activeRef.current = -1;
    setWords(wordList);
    if (spans.length > 0) {
      paintActive(0);
      // Open with the first line already on the reading line.
      scrollToWord(0, "auto");
    }
  }, [html, paintActive, scrollToWord]);

  /* ── Keep the place when the type is resized or the reading line is moved ── */
  useLayoutEffect(() => {
    leadOffsetRef.current = leadOffset; // the effect that mirrors it runs after this one
    if (activeRef.current >= 0) scrollToWord(activeRef.current, "auto");
  }, [readingSize, lineSpacing, leadOffset, scrollToWord]);

  /* ── Manual scroll gestures: hold auto-scroll + re-anchor to viewport ── */
  useEffect(() => {
    const cont = scrollRef.current;
    if (!cont) return;
    const onManual = () => markManualScroll();
    // wheel & touchmove are always user-initiated (can't be triggered by our smooth scroll).
    cont.addEventListener("wheel", onManual, { passive: true });
    cont.addEventListener("touchmove", onManual, { passive: true });
    return () => {
      cont.removeEventListener("wheel", onManual);
      cont.removeEventListener("touchmove", onManual);
    };
  }, [markManualScroll]);

  /* ── Keyboard: Esc exits; arrows / page / space scroll (and count as manual) ── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); handleClose(); return; }
      // A focused slider in the settings uses the arrow keys itself.
      if ((e.target as HTMLElement | null)?.tagName === "INPUT") return;
      const cont = scrollRef.current;
      if (!cont) return;
      const page = cont.clientHeight * 0.8;
      if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        markManualScroll();
        cont.scrollBy({ top: e.key === "PageUp" ? -page : -90, behavior: "smooth" });
      } else if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        markManualScroll();
        cont.scrollBy({ top: e.key === "PageDown" || e.key === " " ? page : 90, behavior: "smooth" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleClose, markManualScroll]);

  /* ── Tap a word to jump there and resume following from that exact spot ── */
  const handleContentClick = useCallback((e: React.MouseEvent) => {
    const target = (e.target as HTMLElement).closest("[data-i]") as HTMLElement | null;
    if (!target) return;
    const i = Number(target.getAttribute("data-i"));
    if (Number.isNaN(i)) return;
    settleUntilRef.current = 0; // explicit placement — let following + auto-scroll resume now
    paintActive(i);
    voice.setCursor(i);
    scrollToWord(i);
  }, [paintActive, scrollToWord, voice]);

  const nudge = useCallback((dir: -1 | 1) => {
    const cont = scrollRef.current;
    if (!cont) return;
    markManualScroll();
    cont.scrollBy({ top: dir * 120, behavior: "smooth" });
  }, [markManualScroll]);

  const toggleMic = useCallback(() => {
    if (voice.listening) voice.stop();
    else voice.start();
  }, [voice]);

  /* ── Settings panel: a tap anywhere else puts it away ── */
  useEffect(() => {
    if (!settingsOpen) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (settingsRef.current?.contains(t) || settingsBtnRef.current?.contains(t)) return;
      setSettingsOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [settingsOpen]);

  const statusText = !voice.supported
    ? "Voice-follow isn't available in this browser — scroll or tap to move."
    : voice.status === "error"
      ? (voice.error || "Something interrupted voice-follow.")
      : voice.reacquiring
        ? "Finding your place — just keep reading"
        : voice.status === "following"
          ? "Following your voice"
          : voice.status === "holding"
            ? "Holding — say a line from the page to pick back up"
            : voice.status === "transcribing"
              ? "Listening — transcribing your voice…"
              : voice.status === "listening"
                ? "Listening for your voice…"
                : "Ready when you are";

  const leadLabel = `${Math.round(leadOffset * 100)}%${leadOffset < 0.5 ? " ↑" : leadOffset > 0.5 ? " ↓" : ""}`;

  return (
    <div
      className={cn("mx mx-pulpit mx-enter mos-preach-pl", voice.listening && "mx-live", mirror && "mx-mirror")}
      data-theme={theme}
      data-s={voice.status}
      data-re={voice.reacquiring || undefined}
      style={{
        ["--mx-pls" as string]: `${readingSize}px`,
        ["--mx-pll" as string]: lineSpacing,
        ["--mx-plo" as string]: `${leadOffset * 100}%`,
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Pulpit Mode"
    >
      {/* ═══ TOP: what it is doing · settings · exit ═══ */}
      <div className="mx-pl-top">
        <span className="mx-pl-status" role="status">
          <i />
          <span>{statusText}</span>
        </span>
        <span className="mx-sp" />
        <button
          ref={settingsBtnRef}
          type="button"
          className="mx-pl-ib"
          onClick={() => setSettingsOpen(o => !o)}
          aria-label="Reading settings"
          aria-expanded={settingsOpen}
          title="Reading settings"
        >
          <ALargeSmall />
        </button>
        <button
          type="button"
          className="mx-pl-ib"
          onClick={handleClose}
          aria-label="Exit Pulpit Mode"
          title="Exit (Esc)"
        >
          <X strokeWidth={2} />
        </button>
      </div>

      {/* ═══ SETTINGS ═══ */}
      <div className="mx-pl-set" ref={settingsRef} hidden={!settingsOpen}>
        <SettingRow label="Reading size" value={`${readingSize}px`}
          range={[28, 64, 1]} current={readingSize} onChange={setReadingSize} />
        <SettingRow label="Line spacing" value={lineSpacing.toFixed(1)}
          range={[1.4, 2.6, 0.1]} current={lineSpacing} onChange={setLineSpacing} />
        <SettingRow label="Sensitivity" value={`${lookahead} words`}
          range={[6, 28, 1]} current={lookahead} onChange={setLookahead} />
        <SettingRow label="Hold delay" value={`${holdSec.toFixed(1)}s`}
          range={[0.6, 4, 0.1]} current={holdSec} onChange={setHoldSec} />
        <SettingRow label="Lead offset" value={leadLabel}
          range={[0.3, 0.7, 0.01]} current={leadOffset} onChange={setLeadOffset} />
        <SettingRow label="Chunk size" value={`${chunkSec.toFixed(1)}s`}
          range={[1, 4, 0.5]} current={chunkSec} onChange={setChunkSec} />
        <div className="mx-r2">
          <span>Theme</span>
          <div className="mx-seg">
            {(["midnight", "sepia"] as const).map((t) => (
              <button key={t} type="button" aria-pressed={theme === t} onClick={() => setTheme(t)}>
                {t === "midnight" ? "Midnight" : "Sepia"}
              </button>
            ))}
          </div>
        </div>
        <div className="mx-r2">
          <span>Mirror (teleprompter glass)</span>
          <div className="mx-seg">
            <button type="button" aria-pressed={!mirror} onClick={() => setMirror(false)}>Off</button>
            <button type="button" aria-pressed={mirror} onClick={() => setMirror(true)}>On</button>
          </div>
        </div>
      </div>

      {/* ═══ READING STAGE ═══ */}
      <div className="mx-pl-mid">
        <div ref={scrollRef} className="mx-pl-scroll" onClick={handleContentClick}>
          <div ref={contentRef} className="mx-pl-text" />
        </div>
        <span className="mx-pl-line" />
      </div>

      {/* A passing hiccup while it keeps listening (e.g. one chunk failed to transcribe) */}
      {voice.error && voice.status !== "error" && (
        <div className="mos-preach-plnote" role="status">{voice.error}</div>
      )}

      {/* ═══ WHAT IT HEARD ═══ */}
      <div className="mx-pl-cap" hidden={!captionVisible}>
        <small>Heard</small>
        <span>{voice.lastTranscript ? `“${voice.lastTranscript}”` : "Your spoken words will show here…"}</span>
        <b title="Transcribed chunks">{voice.chunkCount}</b>
      </div>

      {/* ═══ CONTROLS ═══ */}
      <div className="mx-pl-bot">
        <button type="button" className="mx-pl-ib" onClick={() => nudge(-1)} aria-label="Nudge up" title="Nudge up">
          <ChevronUp strokeWidth={2} />
        </button>
        <button
          type="button"
          className="mx-pl-mic"
          onClick={toggleMic}
          disabled={!voice.supported}
          aria-label={voice.listening ? "Stop voice-follow" : "Start voice-follow"}
          title={voice.listening ? "Stop voice-follow" : "Start voice-follow"}
        >
          {voice.listening ? <Square strokeWidth={2} /> : <Mic strokeWidth={2} />}
        </button>
        <button type="button" className="mx-pl-ib" onClick={() => nudge(1)} aria-label="Nudge down" title="Nudge down">
          <ChevronDown strokeWidth={2} />
        </button>
        <button
          type="button"
          className="mx-pl-ib"
          onClick={() => setCaptionVisible((v) => !v)}
          aria-pressed={captionVisible}
          aria-label={captionVisible ? "Hide caption" : "Show caption"}
          title={captionVisible ? "Hide caption" : "Show caption"}
        >
          <Captions />
        </button>
      </div>
    </div>
  );
}

/* ── Settings row: label, current value, slider ── */
function SettingRow({
  label, value, range, current, onChange,
}: {
  label: string; value: string; range: [min: number, max: number, step: number];
  current: number; onChange: (v: number) => void;
}) {
  return (
    <label className="mx-r">
      <span>{label}</span>
      <output>{value}</output>
      <input
        type="range"
        min={range[0]}
        max={range[1]}
        step={range[2]}
        value={current}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

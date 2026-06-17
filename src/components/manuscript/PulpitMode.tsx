import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Mic, MicOff, X, ChevronUp, ChevronDown, Settings2,
  Eye, EyeOff, Type, StretchVertical, FlipHorizontal, Gauge, Timer,
  MoveVertical, Scissors,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useVoiceFollow } from "@/hooks/useVoiceFollow";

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

  const [words, setWords] = useState<string[]>([]);
  const [captionVisible, setCaptionVisible] = useState(true);

  // ── Settings (React state only — no persistence) ──
  const [readingSize, setReadingSize] = useState(40);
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

  /* ── Center the active word on the reading line ── */
  const scrollToWord = useCallback((i: number) => {
    const cont = scrollRef.current;
    const el = spansRef.current[i];
    if (!cont || !el) return;
    const contRect = cont.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    // Pin the spoken word at the lead-offset line (default just above the 50%
    // reading band) so the preacher reads ahead of the lagging highlight.
    const target = contRect.top + contRect.height * leadOffsetRef.current;
    const delta = (elRect.top + elRect.height / 2) - target;
    if (Math.abs(delta) < 1) return;
    cont.scrollBy({ top: delta, behavior: "smooth" });
  }, []);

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
      el.classList.toggle("pulpit-word--spoken", i < next);
      el.classList.toggle("pulpit-word--active", i === next);
    }
    activeRef.current = next;
  }, []);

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
    container.innerHTML = html;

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
          span.className = "pulpit-word";
          span.setAttribute("data-i", String(spans.length));
          span.textContent = part;
          spans.push(span);
          wordList.push(part);
          frag.appendChild(span);
        }
      }
      textNode.parentNode?.replaceChild(frag, textNode);
    }

    spansRef.current = spans;
    activeRef.current = -1;
    setWords(wordList);
    if (spans.length > 0) paintActive(0);
  }, [html, paintActive]);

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

  /* ── Theme variables (midnight is fully token-driven; sepia adds warm paper tones) ── */
  const themeVars =
    theme === "midnight"
      ? {
          ["--pulpit-bg" as any]: "hsl(var(--charcoal-black))",
          ["--pulpit-bg-2" as any]: "hsl(0 0% 7.5%)",
          ["--pulpit-fg" as any]: "hsl(var(--warm-white))",
        }
      : {
          ["--pulpit-bg" as any]: "hsl(34 30% 13%)",
          ["--pulpit-bg-2" as any]: "hsl(33 27% 17%)",
          ["--pulpit-fg" as any]: "hsl(38 36% 87%)",
        };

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

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col"
      style={{
        ...themeVars,
        background:
          "radial-gradient(120% 80% at 50% 0%, var(--pulpit-bg-2), var(--pulpit-bg))",
      }}
      role="dialog"
      aria-label="Pulpit Mode"
    >
      {/* Scoped styles — word states + reading typography (no global leak). */}
      <style>{`
        .pulpit-stage .pulpit-word {
          color: var(--pulpit-fg);
          transition: color .25s ease, opacity .25s ease, text-shadow .3s ease;
        }
        .pulpit-stage .pulpit-word--spoken { opacity: .3; }
        .pulpit-stage .pulpit-word--active {
          color: hsl(var(--accent));
          opacity: 1;
          text-shadow: 0 0 26px hsl(var(--gold-shadow) / .55), 0 0 54px hsl(var(--gold-shadow) / .3);
        }
        .pulpit-stage .pulpit-reading h1,
        .pulpit-stage .pulpit-reading h2,
        .pulpit-stage .pulpit-reading h3 {
          color: hsl(var(--accent));
          font-weight: 700;
          letter-spacing: .005em;
          opacity: .92;
        }
        .pulpit-stage .pulpit-reading hr {
          border: none;
          border-top: 1px solid hsl(var(--accent) / .25);
          margin: 1.2em 0;
        }
        .pulpit-stage .pulpit-reading em { font-style: italic; color: hsl(var(--accent) / .85); }
        .pulpit-stage .pulpit-reading mark { background: hsl(var(--accent) / .18); color: inherit; border-radius: 3px; padding: 0 .15em; }
      `}</style>

      {/* ═══ TOP BAR ═══ */}
      <div className="relative z-20 flex items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2 text-[hsl(var(--warm-white)/0.55)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--accent))]" />
          <span className="font-display text-xs font-semibold uppercase tracking-[0.14em]">
            Pulpit Mode
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Settings */}
          <Popover>
            <PopoverTrigger asChild>
              <button
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[hsl(var(--accent)/0.15)] bg-[hsl(var(--charcoal-black)/0.6)] text-[hsl(var(--warm-white)/0.75)] backdrop-blur transition-colors hover:text-[hsl(var(--accent))]"
                aria-label="Reading settings"
                title="Reading settings"
              >
                <Settings2 className="h-4 w-4" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 space-y-4">
              <SettingRow icon={<Type className="h-3.5 w-3.5" />} label="Reading size" value={`${readingSize}px`}>
                <Slider value={[readingSize]} min={28} max={64} step={1}
                  onValueChange={(v) => setReadingSize(v[0])} />
              </SettingRow>

              <SettingRow icon={<StretchVertical className="h-3.5 w-3.5" />} label="Line spacing" value={lineSpacing.toFixed(1)}>
                <Slider value={[lineSpacing]} min={1.4} max={2.6} step={0.1}
                  onValueChange={(v) => setLineSpacing(v[0])} />
              </SettingRow>

              <SettingRow icon={<Gauge className="h-3.5 w-3.5" />} label="Sensitivity" value={`${lookahead} words`}>
                <Slider value={[lookahead]} min={6} max={28} step={1}
                  onValueChange={(v) => setLookahead(v[0])} />
              </SettingRow>

              <SettingRow icon={<Timer className="h-3.5 w-3.5" />} label="Hold delay" value={`${holdSec.toFixed(1)}s`}>
                <Slider value={[holdSec]} min={0.6} max={4} step={0.1}
                  onValueChange={(v) => setHoldSec(v[0])} />
              </SettingRow>

              <SettingRow
                icon={<MoveVertical className="h-3.5 w-3.5" />}
                label="Lead offset"
                value={`${Math.round(leadOffset * 100)}%${leadOffset < 0.5 ? " ↑" : leadOffset > 0.5 ? " ↓" : ""}`}
              >
                <Slider value={[leadOffset]} min={0.30} max={0.70} step={0.01}
                  onValueChange={(v) => setLeadOffset(v[0])} />
              </SettingRow>

              <SettingRow icon={<Scissors className="h-3.5 w-3.5" />} label="Chunk size" value={`${chunkSec.toFixed(1)}s`}>
                <Slider value={[chunkSec]} min={1} max={4} step={0.5}
                  onValueChange={(v) => setChunkSec(v[0])} />
              </SettingRow>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-medium text-foreground">Theme</span>
                <div className="flex items-center gap-1 rounded-full border border-border/50 p-0.5">
                  {(["midnight", "sepia"] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setTheme(t)}
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[11px] capitalize transition-colors",
                        theme === t ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <FlipHorizontal className="h-3.5 w-3.5" /> Mirror (teleprompter glass)
                </span>
                <Switch checked={mirror} onCheckedChange={setMirror} />
              </div>
            </PopoverContent>
          </Popover>

          {/* Close */}
          <button
            onClick={handleClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[hsl(var(--accent)/0.15)] bg-[hsl(var(--charcoal-black)/0.6)] text-[hsl(var(--warm-white)/0.75)] backdrop-blur transition-colors hover:text-[hsl(var(--accent))]"
            aria-label="Exit Pulpit Mode"
            title="Exit (Esc)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ═══ READING STAGE ═══ */}
      <div className="pulpit-stage relative min-h-0 flex-1">
        {/* Center reading band */}
        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-10 -translate-y-1/2">
          <div className="mx-auto h-px w-full max-w-5xl bg-gradient-to-r from-transparent via-[hsl(var(--accent)/0.55)] to-transparent" />
          <div className="absolute left-1/2 top-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[hsl(var(--accent))] shadow-[0_0_14px_hsl(var(--gold-shadow)/0.85)]" />
        </div>

        {/* Soft top/bottom fade so words ease in and out of the stage */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 bg-gradient-to-b from-[var(--pulpit-bg)] to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-40 bg-gradient-to-t from-[var(--pulpit-bg)] to-transparent" />

        {/* Scroller */}
        <div
          ref={scrollRef}
          className="h-full overflow-y-auto scrollbar-hide"
          onClick={handleContentClick}
        >
          <div
            ref={contentRef}
            className="pulpit-reading mx-auto max-w-4xl px-6 sm:px-10"
            style={{
              // Big vertical breathing room so the first & last words can still
              // reach the center reading line.
              paddingTop: "46vh",
              paddingBottom: "46vh",
              fontFamily: "'Playfair Display', Georgia, 'Times New Roman', serif",
              fontSize: `${readingSize}px`,
              lineHeight: lineSpacing,
              transform: mirror ? "scaleX(-1)" : undefined,
            }}
          />
        </div>

        {/* ▲▼ nudge controls */}
        <div className="absolute right-3 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-2 sm:right-5">
          <NudgeButton label="Nudge up" onClick={() => nudge(-1)}><ChevronUp className="h-4 w-4" /></NudgeButton>
          <NudgeButton label="Nudge down" onClick={() => nudge(1)}><ChevronDown className="h-4 w-4" /></NudgeButton>
        </div>
      </div>

      {/* ═══ BOTTOM DOCK ═══ */}
      <div className="relative z-20 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
        <div className="flex w-full max-w-2xl items-center gap-3 rounded-2xl border border-[hsl(var(--accent)/0.15)] bg-[hsl(var(--charcoal-black)/0.72)] px-3 py-2.5 backdrop-blur-md">
          {/* Mic toggle */}
          <button
            onClick={toggleMic}
            disabled={!voice.supported}
            className={cn(
              "relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-all",
              !voice.supported && "opacity-40",
              voice.listening
                ? "bg-[hsl(var(--accent)/0.18)] text-[hsl(var(--accent))]"
                : "bg-[hsl(var(--warm-white)/0.08)] text-[hsl(var(--warm-white)/0.8)] hover:text-[hsl(var(--accent))]",
            )}
            aria-label={voice.listening ? "Stop voice-follow" : "Start voice-follow"}
            title={voice.listening ? "Stop voice-follow" : "Start voice-follow"}
          >
            {voice.listening && (
              <span className="absolute inset-0 rounded-full ring-2 ring-[hsl(var(--accent)/0.5)] animate-ping" />
            )}
            {voice.listening ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
          </button>

          {/* Status + live caption */}
          <div className="min-w-0 flex-1">
            <div
              className={cn(
                "truncate text-sm font-medium",
                voice.status === "error"
                  ? "text-[hsl(var(--destructive))]"
                  : voice.reacquiring
                    ? "text-[hsl(var(--accent))]"
                    : "text-[hsl(var(--warm-white)/0.85)]",
              )}
            >
              {statusText}
            </div>
            {captionVisible && (
              <div className="mt-0.5 flex items-center gap-2 text-xs text-[hsl(var(--warm-white)/0.45)]">
                <span className="truncate italic">
                  {voice.lastTranscript ? `“${voice.lastTranscript}”` : "Your spoken words will show here…"}
                </span>
                <span
                  className="ml-auto shrink-0 rounded-full bg-[hsl(var(--accent)/0.12)] px-1.5 py-0.5 font-mono text-[10px] text-[hsl(var(--accent))]"
                  title="Transcribed chunks"
                >
                  {voice.chunkCount}
                </span>
              </div>
            )}
            {voice.error && voice.status !== "error" && (
              <div className="mt-0.5 truncate text-[11px] text-[hsl(var(--destructive)/0.85)]">
                {voice.error}
              </div>
            )}
          </div>

          {/* Hide/show caption */}
          <button
            onClick={() => setCaptionVisible((v) => !v)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[hsl(var(--warm-white)/0.5)] transition-colors hover:text-[hsl(var(--warm-white)/0.9)]"
            aria-label={captionVisible ? "Hide caption" : "Show caption"}
            title={captionVisible ? "Hide caption" : "Show caption"}
          >
            {captionVisible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Settings row ── */
function SettingRow({
  icon, label, value, children,
}: {
  icon: React.ReactNode; label: string; value: string; children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
          {icon} {label}
        </span>
        <span className="font-mono text-[11px] text-muted-foreground">{value}</span>
      </div>
      {children}
    </div>
  );
}

/* ── Nudge button ── */
function NudgeButton({
  label, onClick, children,
}: {
  label: string; onClick: () => void; children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-10 w-10 items-center justify-center rounded-full border border-[hsl(var(--accent)/0.15)] bg-[hsl(var(--charcoal-black)/0.55)] text-[hsl(var(--warm-white)/0.7)] backdrop-blur transition-colors hover:text-[hsl(var(--accent))]"
    >
      {children}
    </button>
  );
}

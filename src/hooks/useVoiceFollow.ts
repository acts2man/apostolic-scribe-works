import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/**
 * useVoiceFollow — the voice-follow engine for Pulpit Mode.
 *
 * Listens to the preacher with the browser's Web Speech API and reports which
 * manuscript word is being spoken so the teleprompter can keep it on the center
 * reading line. It NEVER touches the TipTap editor or the dictation MicButton —
 * those use MediaRecorder + Whisper, a completely separate path.
 *
 * Movement is forward-only: the cursor only walks down the page as words are
 * recognized. When the speaker drifts off-script the cursor simply doesn't
 * advance, so the page holds until they land back on a line that's ahead.
 */

export type VoiceFollowStatus = "idle" | "listening" | "following" | "holding" | "error";

export interface VoiceFollowConfig {
  /** How many words ahead of the cursor to scan for the next match. */
  lookahead: number;
  /** Milliseconds of no forward progress before we report 'holding'. */
  holdMs: number;
}

export interface UseVoiceFollow {
  supported: boolean;
  listening: boolean;
  status: VoiceFollowStatus;
  /** Human-readable recognition error (network / not-allowed / audio-capture …) or null. */
  error: string | null;
  /** Most recent recognized text — surfaced as the live-caption diagnostic. */
  lastTranscript: string;
  /** Count of recognition results received — instantly shows whether speech is heard. */
  resultCount: number;
  start: () => void;
  stop: () => void;
  /** Jump the matching cursor (used when the preacher taps a word to resume there). */
  setCursor: (index: number) => void;
}

/* ──────────────────────────────────────────────────────────────────────────
 * Proven matching core — ported verbatim. Forward movement only.
 * ────────────────────────────────────────────────────────────────────────── */
const norm = (w: string) =>
  w.toLowerCase().replace(/[^a-z0-9']+/g, "").replace(/^'+|'+$/g, "");

function near(a: string, b: string) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, e = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++e > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  if (i < a.length || j < b.length) e++;
  return e <= 1;
}

const match = (s: string, t: string) =>
  s === t || (t.length >= 4 && s.length >= 4 && near(s, t));

/* ────────────────────────────────────────────────────────────────────────── */

export function useVoiceFollow(
  words: string[],
  config: VoiceFollowConfig,
  onAdvance: (spokenIndex: number) => void,
): UseVoiceFollow {
  const supported = useMemo(
    () =>
      typeof window !== "undefined" &&
      !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition),
    [],
  );

  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState<VoiceFollowStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [lastTranscript, setLastTranscript] = useState("");
  const [resultCount, setResultCount] = useState(0);

  // Normalized manuscript words — index aligns 1:1 with the caller's word/span list.
  const normWords = useMemo(() => words.map(norm), [words]);

  // Refs so the long-lived recognition callbacks always read the latest values.
  const normWordsRef = useRef(normWords);
  const onAdvanceRef = useRef(onAdvance);
  const lookaheadRef = useRef(config.lookahead);
  const holdMsRef = useRef(config.holdMs);
  useEffect(() => { normWordsRef.current = normWords; }, [normWords]);
  useEffect(() => { onAdvanceRef.current = onAdvance; }, [onAdvance]);
  useEffect(() => { lookaheadRef.current = config.lookahead; }, [config.lookahead]);
  useEffect(() => { holdMsRef.current = config.holdMs; }, [config.holdMs]);

  const recognitionRef = useRef<any>(null);
  const shouldListenRef = useRef(false);
  const cursorRef = useRef(0);
  const restartTimerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);

  const clearHoldTimer = () => {
    if (holdTimerRef.current != null) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  // After each forward step, start a clock: if nothing advances before it fires,
  // the preacher has gone off-script (or paused) → 'holding'.
  const armHoldTimer = useCallback(() => {
    clearHoldTimer();
    holdTimerRef.current = window.setTimeout(() => {
      setStatus((s) => (s === "following" ? "holding" : s));
    }, Math.max(300, holdMsRef.current));
  }, []);

  const handleResult = useCallback((event: any) => {
    setResultCount((c) => c + 1);

    // Build the freshly-recognized chunk (resultIndex..end).
    let chunk = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      chunk += event.results[i][0].transcript + " ";
    }
    const recognized = chunk.trim();
    if (recognized) setLastTranscript(recognized);

    // Take the last 7 recognized words as the matching tail.
    const tail = recognized.split(/\s+/).map(norm).filter(Boolean).slice(-7);
    if (tail.length === 0) return;

    const w = normWordsRef.current;
    const lookahead = lookaheadRef.current;
    let cursor = cursorRef.current;
    let advanced = false;
    let lastMatched = -1;

    for (const spoken of tail) {
      const end = Math.min(cursor + lookahead, w.length);
      for (let k = cursor; k < end; k++) {
        if (w[k] && match(w[k], spoken)) {
          cursor = k + 1;
          lastMatched = k;
          advanced = true;
          break;
        }
      }
    }

    if (advanced) {
      cursorRef.current = cursor;
      setError(null);
      setStatus("following");
      armHoldTimer();
      if (lastMatched >= 0) onAdvanceRef.current(lastMatched);
    }
  }, [armHoldTimer]);

  const startRecognition = useCallback(() => {
    if (!supported) return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    let rec = recognitionRef.current;
    if (!rec) {
      rec = new SR();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-US";

      rec.onresult = handleResult;

      rec.onerror = (e: any) => {
        const code = e?.error || "unknown";
        if (code === "no-speech" || code === "aborted") {
          // Benign and common — onend will auto-restart. Don't disrupt the UI.
          return;
        }
        if (code === "not-allowed" || code === "service-not-allowed" || code === "audio-capture") {
          shouldListenRef.current = false;
          clearHoldTimer();
          setError(
            code === "audio-capture"
              ? "No microphone was found."
              : "Microphone access was blocked. Allow it in your browser, then start again.",
          );
          setStatus("error");
          setListening(false);
        } else if (code === "network") {
          setError("Network interrupted voice-follow — it will keep trying.");
        } else {
          setError(`Voice-follow error: ${code}`);
        }
      };

      rec.onend = () => {
        // Auto-restart while we're meant to be listening (250ms debounce).
        if (!shouldListenRef.current) return;
        if (restartTimerRef.current != null) clearTimeout(restartTimerRef.current);
        restartTimerRef.current = window.setTimeout(() => {
          if (!shouldListenRef.current) return;
          try { rec.start(); } catch { /* already started */ }
        }, 250);
      };

      recognitionRef.current = rec;
    }

    try { rec.start(); } catch { /* InvalidStateError if already running */ }
  }, [supported, handleResult]);

  const start = useCallback(() => {
    if (!supported) {
      setStatus("error");
      setError("Voice-follow isn't supported in this browser.");
      return;
    }
    shouldListenRef.current = true;
    setError(null);
    setListening(true);
    setStatus("listening");
    startRecognition();
  }, [supported, startRecognition]);

  const stop = useCallback(() => {
    shouldListenRef.current = false;
    if (restartTimerRef.current != null) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    clearHoldTimer();
    const rec = recognitionRef.current;
    if (rec) { try { rec.stop(); } catch { /* noop */ } }
    setListening(false);
    setStatus("idle");
  }, []);

  const setCursor = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(index, normWordsRef.current.length));
    cursorRef.current = clamped;
    if (shouldListenRef.current) {
      setStatus("following");
      armHoldTimer();
    }
  }, [armHoldTimer]);

  // Tear down recognition + timers on unmount.
  useEffect(() => {
    return () => {
      shouldListenRef.current = false;
      if (restartTimerRef.current != null) clearTimeout(restartTimerRef.current);
      clearHoldTimer();
      const rec = recognitionRef.current;
      if (rec) {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        try { rec.stop(); } catch { /* noop */ }
      }
      recognitionRef.current = null;
    };
  }, []);

  return { supported, listening, status, error, lastTranscript, resultCount, start, stop, setCursor };
}

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

/**
 * useVoiceFollow — the voice-follow engine for Pulpit Mode.
 *
 * Input: a persistent mic stream captured in short windows and transcribed
 * server-side through the existing transcribe-audio edge function (MediaRecorder
 * → base64 → Whisper, the same path MicButton uses).
 *
 * Sync model (reworked to never drift on its own):
 *  - Multi-word RUN match: the cursor only moves when ≥ MIN_RUN consecutive
 *    transcribed words match consecutive script words. A lone matched word never
 *    advances, so stray/hallucinated words during silence can't walk the page.
 *  - Silence gate: an AnalyserNode tracks input level; windows that never rise
 *    above the noise floor are never sent (and the edge function's noSpeech is
 *    honored as "no input — do not advance"). This is a cost-saving backstop;
 *    the run match is the primary guard.
 *  - Re-acquire: when the preacher scrolls/skips, or ~45s pass with no advance,
 *    the engine searches a WIDE range (the on-screen viewport ± margin) for a
 *    longer run and snaps the cursor wherever they actually are, then returns to
 *    normal forward follow.
 *
 * Cost guard: stop() releases the mic stream AND halts the loop, so nothing is
 * captured or billed while idle.
 */

export type VoiceFollowStatus =
  | "idle" | "listening" | "transcribing" | "following" | "holding" | "error";

export interface VoiceFollowConfig {
  /** How many words ahead of the cursor to scan during normal forward follow. */
  lookahead: number;
  /** Milliseconds of no forward progress before we report 'holding'. */
  holdMs: number;
  /** Length of each capture/transcription window, in milliseconds (~1500). */
  chunkMs: number;
}

export interface UseVoiceFollow {
  supported: boolean;
  listening: boolean;
  status: VoiceFollowStatus;
  /** True while searching the viewport for the preacher's place (wide search). */
  reacquiring: boolean;
  /** Human-readable error (mic blocked / transcription hiccup …) or null. */
  error: string | null;
  /** Most recent transcribed text — surfaced as the live-caption diagnostic. */
  lastTranscript: string;
  /** Count of successfully transcribed chunks — instant "is audio flowing?" signal. */
  chunkCount: number;
  start: () => void;
  stop: () => void;
  /** Jump the matching cursor (tap-a-word-to-jump); also exits re-acquire. */
  setCursor: (index: number) => void;
  /** Re-anchor matching to the on-screen viewport (called on manual scroll). */
  reacquire: () => void;
}

/* ── Tuning constants ── */
const MIN_RUN = 2;             // consecutive words needed in normal forward follow
const MIN_RUN_REACQUIRE = 3;   // longer run needed for the wide viewport search
const REACQUIRE_MARGIN = 40;   // words of slack around the visible range
const NO_ADVANCE_REACQUIRE_MS = 45000; // lost the speaker → go wide
const SILENCE_PEAK_THRESHOLD = 0.022; // time-domain peak (0..1); below = true silence
const TAIL_WORDS = 7;          // how many recent transcribed words to match on

/* ──────────────────────────────────────────────────────────────────────────
 * Matching primitives — norm / near / match ported verbatim. (UNCHANGED)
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

/**
 * Find the best run of consecutive tail words matching consecutive script words
 * inside w[start, end). Returns the script index where the run ENDS (the most
 * recently spoken matched word) plus the run length, or null if none reaches
 * minRun. Ties prefer the longest run, then the most recent tail words, then the
 * furthest script position.
 */
function bestRun(
  tail: string[], w: string[], start: number, end: number, minRun: number,
): { scriptEnd: number; runLen: number } | null {
  let best: { scriptEnd: number; runLen: number; tailEnd: number } | null = null;
  for (let p = start; p < end; p++) {
    for (let a = 0; a < tail.length; a++) {
      let r = 0;
      while (p + r < end && a + r < tail.length && w[p + r] && match(w[p + r], tail[a + r])) r++;
      if (r >= minRun) {
        const scriptEnd = p + r - 1;
        const tailEnd = a + r - 1;
        if (
          !best ||
          r > best.runLen ||
          (r === best.runLen && tailEnd > best.tailEnd) ||
          (r === best.runLen && tailEnd === best.tailEnd && scriptEnd > best.scriptEnd)
        ) {
          best = { scriptEnd, runLen: r, tailEnd };
        }
      }
    }
  }
  return best ? { scriptEnd: best.scriptEnd, runLen: best.runLen } : null;
}

/* ── Audio helpers (reused verbatim from MicButton's working pattern) ── */
function pickMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "audio/webm";
  return MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
    ? "audio/webm;codecs=opus"
    : MediaRecorder.isTypeSupported("audio/mp4") // Safari / iOS
      ? "audio/mp4"
      : "audio/webm";
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunkSize)));
  }
  return btoa(binary);
}

/* ────────────────────────────────────────────────────────────────────────── */

export function useVoiceFollow(
  words: string[],
  config: VoiceFollowConfig,
  onAdvance: (spokenIndex: number) => void,
  getViewportRange?: () => { start: number; end: number } | null,
): UseVoiceFollow {
  const supported = useMemo(
    () =>
      typeof window !== "undefined" &&
      typeof navigator !== "undefined" &&
      !!navigator.mediaDevices?.getUserMedia &&
      typeof (window as any).MediaRecorder !== "undefined",
    [],
  );

  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState<VoiceFollowStatus>("idle");
  const [reacquiring, setReacquiring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastTranscript, setLastTranscript] = useState("");
  const [chunkCount, setChunkCount] = useState(0);

  // Normalized manuscript words — index aligns 1:1 with the caller's word/span list.
  const normWords = useMemo(() => words.map(norm), [words]);

  // Refs so long-lived capture callbacks always read the latest values.
  const normWordsRef = useRef(normWords);
  const onAdvanceRef = useRef(onAdvance);
  const getViewportRangeRef = useRef(getViewportRange);
  const lookaheadRef = useRef(config.lookahead);
  const holdMsRef = useRef(config.holdMs);
  const chunkMsRef = useRef(config.chunkMs);
  useEffect(() => { normWordsRef.current = normWords; }, [normWords]);
  useEffect(() => { onAdvanceRef.current = onAdvance; }, [onAdvance]);
  useEffect(() => { getViewportRangeRef.current = getViewportRange; }, [getViewportRange]);
  useEffect(() => { lookaheadRef.current = config.lookahead; }, [config.lookahead]);
  useEffect(() => { holdMsRef.current = config.holdMs; }, [config.holdMs]);
  useEffect(() => { chunkMsRef.current = config.chunkMs; }, [config.chunkMs]);

  const runningRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const mimeRef = useRef<string>("audio/webm");
  const cycleTimerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const reacquireRef = useRef(false);
  const reacquireTimerRef = useRef<number | null>(null);
  const cursorRef = useRef(0);

  // Silence gate (AnalyserNode off the persistent stream).
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const levelTimerRef = useRef<number | null>(null);
  const windowPeakRef = useRef(0);

  const clearHoldTimer = () => {
    if (holdTimerRef.current != null) { clearTimeout(holdTimerRef.current); holdTimerRef.current = null; }
  };
  const clearReacquireTimer = () => {
    if (reacquireTimerRef.current != null) { clearTimeout(reacquireTimerRef.current); reacquireTimerRef.current = null; }
  };

  // After each forward step, start a clock: no advance before it fires → 'holding'.
  const armHoldTimer = useCallback(() => {
    clearHoldTimer();
    holdTimerRef.current = window.setTimeout(() => {
      setStatus((s) => (s === "following" ? "holding" : s));
    }, Math.max(300, holdMsRef.current));
  }, []);

  const enterReacquire = useCallback(() => {
    if (!runningRef.current || reacquireRef.current) return;
    reacquireRef.current = true;
    setReacquiring(true);
  }, []);

  const exitReacquire = useCallback(() => {
    if (!reacquireRef.current) return;
    reacquireRef.current = false;
    setReacquiring(false);
  }, []);

  // No forward progress for a while → we've lost the speaker, go wide.
  const armReacquireTimer = useCallback(() => {
    clearReacquireTimer();
    reacquireTimerRef.current = window.setTimeout(() => {
      enterReacquire();
    }, NO_ADVANCE_REACQUIRE_MS);
  }, [enterReacquire]);

  /* ── Matching core driver: multi-word run match, normal vs wide re-acquire ── */
  const feed = useCallback((transcript: string) => {
    const tail = transcript.split(/\s+/).map(norm).filter(Boolean).slice(-TAIL_WORDS);
    if (tail.length < MIN_RUN) return;

    const w = normWordsRef.current;
    let scriptEnd = -1;

    if (reacquireRef.current) {
      // WIDE search: the on-screen viewport ± margin, require a longer run.
      const vr = getViewportRangeRef.current?.();
      const start = vr ? Math.max(0, vr.start - REACQUIRE_MARGIN) : 0;
      const end = vr ? Math.min(w.length, vr.end + 1 + REACQUIRE_MARGIN) : w.length;
      const best = bestRun(tail, w, start, end, MIN_RUN_REACQUIRE);
      if (best) {
        cursorRef.current = best.scriptEnd + 1;
        scriptEnd = best.scriptEnd;
        exitReacquire();
      }
    } else {
      // NORMAL forward follow: [cursor, cursor+lookahead), short run.
      const cursor = cursorRef.current;
      const end = Math.min(cursor + lookaheadRef.current, w.length);
      const best = bestRun(tail, w, cursor, end, MIN_RUN);
      if (best) {
        cursorRef.current = best.scriptEnd + 1;
        scriptEnd = best.scriptEnd;
      }
    }

    if (scriptEnd >= 0) {
      setError(null);
      setStatus("following");
      armHoldTimer();
      armReacquireTimer();
      onAdvanceRef.current(scriptEnd);
    }
  }, [armHoldTimer, armReacquireTimer, exitReacquire]);

  /* ── Transcribe one captured window via the existing edge function ── */
  const transcribeChunk = useCallback(async (blob: Blob) => {
    setStatus((s) => (s === "listening" || s === "transcribing" ? "transcribing" : s));
    let base64: string;
    try {
      base64 = await blobToBase64(blob);
    } catch {
      return;
    }
    try {
      const { data, error: fnError } = await invokeEdgeFunction("transcribe-audio", { audioBase64: base64, mimeType: blob.type }, TIMEOUT.TRANSCRIPTION);
      if (fnError) throw fnError;
      setChunkCount((c) => c + 1);
      const text = (data?.transcript || "").trim();
      // noSpeech (or empty) → no input; do NOT advance.
      if (data?.noSpeech || !text) return;
      setLastTranscript(text);
      feed(text);
    } catch {
      // Surface the failure but keep going on the next chunk (don't stop the loop).
      setError("Voice-follow couldn't reach transcription — retrying on the next chunk.");
    }
  }, [feed]);

  /* ── Cycle a fresh short-lived recorder per window over the persistent stream.
   * Each window stop() finalizes a COMPLETE, self-contained webm/m4a file — the
   * only shape Whisper can decode standalone (and what makes iPad's mp4 work). ── */
  const startCycleRef = useRef<() => void>(() => {});
  const startCycle = useCallback(() => {
    if (!runningRef.current) return;
    const stream = streamRef.current;
    if (!stream) return;

    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, { mimeType: mimeRef.current });
    } catch {
      try { rec = new MediaRecorder(stream); } catch { return; }
    }

    const chunks: Blob[] = [];
    rec.ondataavailable = (e: BlobEvent) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = () => {
      const windowPeak = windowPeakRef.current;
      // Immediately open the next window so we keep capturing during network I/O.
      if (runningRef.current) startCycleRef.current();
      if (chunks.length === 0) return;
      const blob = new Blob(chunks, { type: chunks[0].type || mimeRef.current });
      if (blob.size <= 1024) return; // near-empty container
      // Silence gate (backstop): skip windows that never rose above the noise floor.
      if (analyserRef.current && windowPeak < SILENCE_PEAK_THRESHOLD) return;
      void transcribeChunk(blob);
    };

    recorderRef.current = rec;
    try { rec.start(); } catch { return; }
    windowPeakRef.current = 0; // reset per-window peak for the silence gate

    if (cycleTimerRef.current != null) clearTimeout(cycleTimerRef.current);
    cycleTimerRef.current = window.setTimeout(() => {
      const r = recorderRef.current;
      if (r && r.state !== "inactive") {
        try { r.stop(); } catch { /* noop */ }
      }
    }, Math.max(1000, chunkMsRef.current));
  }, [transcribeChunk]);
  useEffect(() => { startCycleRef.current = startCycle; }, [startCycle]);

  // Attach an analyser to the persistent stream and track per-window peak level.
  const setupAnalyser = useCallback((stream: MediaStream) => {
    try {
      const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AC) return;
      const ctx: AudioContext = new AC();
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser); // not connected to destination — no playback
      audioCtxRef.current = ctx;
      sourceRef.current = source;
      analyserRef.current = analyser;
      const buf = new Uint8Array(analyser.fftSize);
      levelTimerRef.current = window.setInterval(() => {
        const an = analyserRef.current;
        if (!an) return;
        an.getByteTimeDomainData(buf);
        let peak = 0;
        for (let i = 0; i < buf.length; i++) {
          const dev = Math.abs(buf[i] - 128) / 128;
          if (dev > peak) peak = dev;
        }
        if (peak > windowPeakRef.current) windowPeakRef.current = peak;
      }, 50);
    } catch {
      analyserRef.current = null; // degrade gracefully — silence gate simply disabled
    }
  }, []);

  // Hardware/timer teardown (no state writes — safe to call on unmount).
  const teardown = useCallback(() => {
    runningRef.current = false;
    reacquireRef.current = false;
    if (cycleTimerRef.current != null) { clearTimeout(cycleTimerRef.current); cycleTimerRef.current = null; }
    clearHoldTimer();
    clearReacquireTimer();
    if (levelTimerRef.current != null) { clearInterval(levelTimerRef.current); levelTimerRef.current = null; }
    const rec = recorderRef.current;
    if (rec) {
      rec.ondataavailable = null;
      rec.onstop = null; // prevents the auto-restart from firing on a manual stop
      try { if (rec.state !== "inactive") rec.stop(); } catch { /* noop */ }
    }
    recorderRef.current = null;
    try { sourceRef.current?.disconnect(); } catch { /* noop */ }
    sourceRef.current = null;
    analyserRef.current = null;
    const ctx = audioCtxRef.current;
    if (ctx) { try { ctx.close(); } catch { /* noop */ } }
    audioCtxRef.current = null;
    windowPeakRef.current = 0;
    const stream = streamRef.current;
    if (stream) stream.getTracks().forEach((t) => t.stop()); // releases the mic → cost guard
    streamRef.current = null;
  }, []);

  const start = useCallback(async () => {
    if (!supported) {
      setStatus("error");
      setError("Voice-follow needs microphone recording, which isn't available in this browser.");
      return;
    }
    if (runningRef.current) return;
    setError(null);
    setStatus("listening");

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e: any) {
      const name = e?.name;
      runningRef.current = false;
      setListening(false);
      setStatus("error");
      if (name === "NotAllowedError" || name === "SecurityError") {
        setError("Microphone access was blocked. Allow it in your browser, then start again.");
      } else if (name === "NotFoundError") {
        setError("No microphone was found.");
      } else {
        setError("Could not access the microphone.");
      }
      return;
    }

    streamRef.current = stream;
    mimeRef.current = pickMimeType();
    setupAnalyser(stream);
    runningRef.current = true;
    setListening(true);
    armReacquireTimer(); // if no run locks within 4s, go wide and find them
    startCycle();
  }, [supported, startCycle, armReacquireTimer, setupAnalyser]);

  const stop = useCallback(() => {
    teardown();
    setListening(false);
    setStatus("idle");
    setReacquiring(false);
  }, [teardown]);

  const setCursor = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(index, normWordsRef.current.length));
    cursorRef.current = clamped;
    exitReacquire();
    if (runningRef.current) {
      setStatus("following");
      armHoldTimer();
      armReacquireTimer();
    }
  }, [armHoldTimer, armReacquireTimer, exitReacquire]);

  const reacquire = useCallback(() => {
    enterReacquire();
  }, [enterReacquire]);

  // Release the mic + timers on unmount.
  useEffect(() => () => teardown(), [teardown]);

  return {
    supported, listening, status, reacquiring, error, lastTranscript, chunkCount,
    start, stop, setCursor, reacquire,
  };
}

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * useVoiceFollow — the voice-follow engine for Pulpit Mode.
 *
 * Input source: a persistent microphone stream whose audio is captured in short
 * (~2s) windows and transcribed SERVER-SIDE through the existing transcribe-audio
 * edge function (the same MediaRecorder → base64 → Whisper path MicButton uses).
 * This replaces the Web Speech API, which depended on reaching Google's servers
 * and failed on filtered networks, non-Chrome browsers, and iPad.
 *
 * The matching core below (norm / near / match, forward-only, last-7-word tail,
 * scan [cursor, cursor+lookahead), cursor = found + 1) is UNCHANGED — only the
 * thing that produces transcript text changed.
 *
 * Cost guard: Whisper bills per minute of audio. stop() releases the mic stream
 * AND halts the transcription loop, so nothing is captured or billed while idle.
 */

export type VoiceFollowStatus =
  | "idle" | "listening" | "transcribing" | "following" | "holding" | "error";

export interface VoiceFollowConfig {
  /** How many words ahead of the cursor to scan for the next match. */
  lookahead: number;
  /** Milliseconds of no forward progress before we report 'holding'. */
  holdMs: number;
  /** Length of each capture/transcription window, in milliseconds (~2000). */
  chunkMs: number;
}

export interface UseVoiceFollow {
  supported: boolean;
  listening: boolean;
  status: VoiceFollowStatus;
  /** Human-readable error (mic blocked / transcription hiccup …) or null. */
  error: string | null;
  /** Most recent transcribed text — surfaced as the live-caption diagnostic. */
  lastTranscript: string;
  /** Count of successfully transcribed chunks — instant "is audio flowing?" signal. */
  chunkCount: number;
  start: () => void;
  stop: () => void;
  /** Jump the matching cursor (used when the preacher taps a word to resume there). */
  setCursor: (index: number) => void;
}

/* ──────────────────────────────────────────────────────────────────────────
 * Proven matching core — ported verbatim. Forward movement only. (UNCHANGED)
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
  const [error, setError] = useState<string | null>(null);
  const [lastTranscript, setLastTranscript] = useState("");
  const [chunkCount, setChunkCount] = useState(0);

  // Normalized manuscript words — index aligns 1:1 with the caller's word/span list.
  const normWords = useMemo(() => words.map(norm), [words]);

  // Refs so long-lived capture callbacks always read the latest values.
  const normWordsRef = useRef(normWords);
  const onAdvanceRef = useRef(onAdvance);
  const lookaheadRef = useRef(config.lookahead);
  const holdMsRef = useRef(config.holdMs);
  const chunkMsRef = useRef(config.chunkMs);
  useEffect(() => { normWordsRef.current = normWords; }, [normWords]);
  useEffect(() => { onAdvanceRef.current = onAdvance; }, [onAdvance]);
  useEffect(() => { lookaheadRef.current = config.lookahead; }, [config.lookahead]);
  useEffect(() => { holdMsRef.current = config.holdMs; }, [config.holdMs]);
  useEffect(() => { chunkMsRef.current = config.chunkMs; }, [config.chunkMs]);

  const runningRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const mimeRef = useRef<string>("audio/webm");
  const cycleTimerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const cursorRef = useRef(0);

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

  /* ── Matching core driver (UNCHANGED logic; now fed a transcript string) ── */
  const feed = useCallback((transcript: string) => {
    // Take the last 7 transcribed words as the matching tail.
    const tail = transcript.split(/\s+/).map(norm).filter(Boolean).slice(-7);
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

  /* ── Transcribe one captured window via the existing edge function ── */
  const transcribeChunk = useCallback(async (blob: Blob) => {
    // Before we've locked onto the script, reflect that audio is being processed.
    setStatus((s) => (s === "listening" || s === "transcribing" ? "transcribing" : s));
    let base64: string;
    try {
      base64 = await blobToBase64(blob);
    } catch {
      return;
    }
    try {
      const { data, error: fnError } = await supabase.functions.invoke("transcribe-audio", {
        body: { audioBase64: base64, mimeType: blob.type },
      });
      if (fnError) throw fnError;
      setChunkCount((c) => c + 1);
      const text = (data?.transcript || "").trim();
      if (text) {
        setLastTranscript(text);
        feed(text);
      }
      // data.noSpeech → a silent window; the hold timer handles 'holding'.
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
      // Immediately open the next window so we keep capturing during network I/O.
      if (runningRef.current) startCycleRef.current();
      if (chunks.length === 0) return;
      const blob = new Blob(chunks, { type: chunks[0].type || mimeRef.current });
      if (blob.size > 1024) void transcribeChunk(blob); // skip near-empty containers
    };

    recorderRef.current = rec;
    try { rec.start(); } catch { return; }

    if (cycleTimerRef.current != null) clearTimeout(cycleTimerRef.current);
    cycleTimerRef.current = window.setTimeout(() => {
      const r = recorderRef.current;
      if (r && r.state !== "inactive") {
        try { r.stop(); } catch { /* noop */ }
      }
    }, Math.max(1000, chunkMsRef.current));
  }, [transcribeChunk]);
  useEffect(() => { startCycleRef.current = startCycle; }, [startCycle]);

  // Hardware/timer teardown (no state writes — safe to call on unmount).
  const teardown = useCallback(() => {
    runningRef.current = false;
    if (cycleTimerRef.current != null) { clearTimeout(cycleTimerRef.current); cycleTimerRef.current = null; }
    clearHoldTimer();
    const rec = recorderRef.current;
    if (rec) {
      rec.ondataavailable = null;
      rec.onstop = null; // prevents the auto-restart from firing on a manual stop
      try { if (rec.state !== "inactive") rec.stop(); } catch { /* noop */ }
    }
    recorderRef.current = null;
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
    runningRef.current = true;
    setListening(true);
    startCycle();
  }, [supported, startCycle]);

  const stop = useCallback(() => {
    teardown();
    setListening(false);
    setStatus("idle");
  }, [teardown]);

  const setCursor = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(index, normWordsRef.current.length));
    cursorRef.current = clamped;
    if (runningRef.current) {
      setStatus("following");
      armHoldTimer();
    }
  }, [armHoldTimer]);

  // Release the mic + timers on unmount.
  useEffect(() => () => teardown(), [teardown]);

  return { supported, listening, status, error, lastTranscript, chunkCount, start, stop, setCursor };
}

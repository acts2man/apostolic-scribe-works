import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";
import { Captions, Maximize, Minimize, Pause, Play, Volume2, VolumeX } from "lucide-react";

/** The public site's video player (owner, 2026-12-17: "like Wistia", in the brand gold).
 *  - Before it plays, while paused, and over the silent autoplay preview: a slightly transparent gold
 *    rounded-rectangle play button in the middle (owner asked for it on the autoplay film too).
 *  - `autoplay`: it plays silently while a third of it is on screen and pauses off screen, with a pulsing
 *    speaker badge top right; a click anywhere starts it again from 0:00 with sound. Reduced-motion and
 *    data-saver visitors get the poster and the play button instead.
 *  - The gold control bar (play, time, seek, captions, sound, full screen) shows whenever it is paused; while it
 *    plays it shows for 5 s after play, a mouse move or a tap, then hides (owner, 2026-12-17), and stays while the
 *    pointer is on the bar itself or keyboard focus is in it.
 *  - Captions are off unless the viewer turns them on (owner). The file loads only when played (preload none). */
export function VideoPlayer({ src, poster, captions, title, note, autoplay }: { src: string; poster: string; captions?: string; title: string; note?: ReactNode; autoplay?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [allowed, setAllowed] = useState(false);
  const [sound, setSound] = useState(false);       // false: the silent preview (autoplay only); true: watching
  const [started, setStarted] = useState(false);   // played at least once with sound
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [cc, setCc] = useState(false);
  const [full, setFull] = useState(false);
  const [poke, setPoke] = useState(false);         // controls shown for a moment after a touch or a mouse move
  const pokeTimer = useRef<number>();
  const preview = !!autoplay && allowed && !sound;

  useEffect(() => {
    if (!autoplay || reduce) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    setAllowed(true);
  }, [autoplay, reduce]);

  // the silent preview plays only while at least a third of it is on screen
  useEffect(() => {
    const v = ref.current; if (!v || !preview) return;
    v.muted = true;  // React does not always set the attribute; a muted video is the only kind a browser autoplays
    const show = (on: boolean) => { if (on) v.play().catch(() => undefined); else v.pause(); };
    const io = new IntersectionObserver(([e]) => show(e.isIntersecting), { threshold: 0.35 });
    io.observe(v);
    return () => io.disconnect();
  }, [preview]);

  useEffect(() => {
    const t = ref.current?.textTracks?.[0];
    if (t) t.mode = cc && !preview ? "showing" : "hidden";
  }, [cc, preview]);

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === frameRef.current);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);
  useEffect(() => () => window.clearTimeout(pokeTimer.current), []);

  const nudge = useCallback(() => {
    setPoke(true);
    window.clearTimeout(pokeTimer.current);
    pokeTimer.current = window.setTimeout(() => setPoke(false), 5000);  // owner: hide after 5 s without a move or tap
  }, []);

  /** Start (or restart, from the preview) with sound. */
  const startWithSound = () => {
    const v = ref.current; if (!v) return;
    const fromPreview = preview;
    setSound(true); setStarted(true);
    v.loop = false; v.muted = false; setMuted(false);
    if (fromPreview) v.currentTime = 0;
    v.play().catch(() => undefined);
  };
  const toggle = () => {
    const v = ref.current; if (!v) return;
    if (!started || preview) return startWithSound();
    if (v.paused) v.play().catch(() => undefined); else v.pause();
  };
  const seek = (s: number) => { const v = ref.current; if (v && Number.isFinite(s)) { v.currentTime = s; setTime(s); } };
  const toggleMute = () => { const v = ref.current; if (!v) return; v.muted = !v.muted; setMuted(v.muted); };
  const toggleFull = () => {
    const f = frameRef.current; const v = ref.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!f || !v) return;
    if (document.fullscreenElement) { document.exitFullscreen().catch(() => undefined); return; }
    if (f.requestFullscreen) f.requestFullscreen().catch(() => undefined);
    else v.webkitEnterFullscreen?.();  // iPhone Safari: only the video element can go full screen
  };

  const showBar = started && !preview;
  // when playback starts (or restarts) the bar shows for 5 s, then hides until the next move or tap
  useEffect(() => { if (playing && showBar) nudge(); }, [playing, showBar, nudge]);
  const cls = ["s-hvid", preview && "is-preview", started && "is-started", playing && "is-playing", (poke || !playing) && "is-awake"].filter(Boolean).join(" ");
  const p = dur ? (time / dur) * 100 : 0;

  return (
    <figure className={cls}>
      <div className="frame" ref={frameRef} onPointerMove={showBar ? nudge : undefined} onPointerDown={showBar ? nudge : undefined}>
        <video ref={ref} playsInline muted={preview} loop={preview} preload={preview ? "metadata" : "none"} poster={poster} aria-label={title}
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
          onDurationChange={(e) => setDur(e.currentTarget.duration)}>
          <source src={src} type="video/mp4" />
          {captions && <track kind="captions" src={captions} srcLang="en" label="English" />}
        </video>

        {/* the whole picture is the play / pause target */}
        <button type="button" className="s-vp-hit" onClick={toggle}
          aria-label={preview ? `Play ${title} from the beginning with sound` : !started ? `Play ${title}` : playing ? "Pause" : "Play"} />

        {(preview || !playing) && (
          <span className="s-vp-big" aria-hidden="true"><Play /></span>
        )}

        {preview && (
          <span className="s-vp-speaker" aria-hidden="true"><Volume2 /><span className="tip">Click for sound</span></span>
        )}

        {showBar && (
          <div className="s-vp-bar" onPointerDown={nudge}>
            <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>{playing ? <Pause /> : <Play />}</button>
            <span className="tm">{fmt(time)}</span>
            <input className="seek" type="range" min={0} max={dur || 0} step={0.1} value={time} aria-label="Seek"
              style={{ ["--p" as string]: `${p}%` }} onChange={(e) => seek(Number(e.target.value))} />
            <span className="tm dim">{fmt(dur)}</span>
            {captions && <button type="button" className={cc ? "on" : undefined} onClick={() => setCc(!cc)} aria-pressed={cc} aria-label="Captions"><Captions /></button>}
            <button type="button" onClick={toggleMute} aria-label={muted ? "Turn sound on" : "Mute"}>{muted ? <VolumeX /> : <Volume2 />}</button>
            <button type="button" onClick={toggleFull} aria-label={full ? "Exit full screen" : "Full screen"}>{full ? <Minimize /> : <Maximize />}</button>
          </div>
        )}
      </div>
      {note && <figcaption>{note}</figcaption>}
    </figure>
  );
}

function fmt(s: number) {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

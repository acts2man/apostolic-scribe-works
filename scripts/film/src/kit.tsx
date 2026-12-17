// Shared motion pieces for the film: backgrounds, reveals, lower thirds, photographs, the app frame, and the
// cue clock that lets a scene time its animation to the words Parker is saying.
import React, { createContext, useContext } from "react";
import { AbsoluteFill, Easing, Img, OffthreadVideo, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, P, sans, serif, type Hue } from "./theme";

/* ── the cue clock ──────────────────────────────────────────────────────────────────────────────────── */
export type SceneInfo = { id: string; say: string; lead: number; voice: number; dur: number; clipFrom?: number };
const Ctx = createContext<SceneInfo>({ id: "", say: "", lead: 0, voice: 1, dur: 1 });
export const SceneProvider = Ctx.Provider;
export const useScene = () => useContext(Ctx);
/** The frame (within the scene) at which Parker reaches `phrase`, estimated from its place in the line. */
export function useCue() {
  const s = useScene();
  return (phrase: string, offset = 0) => {
    const i = s.say.indexOf(phrase);
    const at = i < 0 ? 0 : i / Math.max(1, s.say.length);
    return Math.round(s.lead + at * s.voice) + offset;
  };
}

/* ── easing helpers ─────────────────────────────────────────────────────────────────────────────────── */
export const ease = Easing.bezier(0.22, 1, 0.36, 1);
export function useIn(at: number, len = 18) {
  const f = useCurrentFrame();
  return interpolate(f, [at, at + len], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
}
/** 0→1 entering at `at`, 1→0 leaving at `out` (frames within the scene). */
export function useInOut(at: number, out: number, len = 16) {
  const f = useCurrentFrame();
  const a = interpolate(f, [at, at + len], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  const b = interpolate(f, [out - len, out], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  return Math.min(a, b);
}
export function useSpring(at: number, damping = 18) {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  return spring({ frame: f - at, fps, config: { damping, mass: 0.8 } });
}

/* ── backgrounds ────────────────────────────────────────────────────────────────────────────────────── */
/** The scene's own lamp glow and drifting gold motes. The navy itself is one continuous layer under the whole
 *  film (`Ground`), so scenes can slide over it (2026-12-17). */
export const Backdrop: React.FC<{ glow?: [number, number]; motes?: number; children?: React.ReactNode }> = ({ glow = [50, 40], motes = 36, children }) => {
  const f = useCurrentFrame();
  const gx = glow[0] + Math.sin(f / 140) * 4, gy = glow[1] + Math.cos(f / 170) * 3;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at ${gx}% ${gy}%, rgba(52,72,105,.55) 0%, rgba(26,35,50,0) 55%)` }}>
      {Array.from({ length: motes }, (_, i) => {
        const x = random(`x${i}`) * 100, y0 = random(`y${i}`) * 110, sp = 0.02 + random(`s${i}`) * 0.05, r = 1.5 + random(`r${i}`) * 3.5;
        const y = (y0 - f * sp + 220) % 110 - 5; const tw = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(f / (20 + i) + i));
        return <div key={i} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: r, height: r, borderRadius: r, background: C.gold2, opacity: tw * 0.55, filter: "blur(0.6px)", boxShadow: `0 0 ${r * 4}px ${C.gold}` }} />;
      })}
      {children}
    </AbsoluteFill>
  );
};
/** The one navy ground under the whole film, with a slowly wandering light and the film grain. */
export const Ground: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const f = useCurrentFrame();
  const gx = 50 + Math.sin(f / 300) * 14, gy = 45 + Math.cos(f / 380) * 10;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at ${gx}% ${gy}%, #2a3a55 0%, ${C.navy} 45%, ${C.ink} 100%)` }}>
      {children}
      <Grain />
    </AbsoluteFill>
  );
};
export const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: 0.07, mixBlendMode: "overlay" }}>
      <svg width="100%" height="100%"><filter id={`g${f % 6}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 6} /></filter><rect width="100%" height="100%" filter={`url(#g${f % 6})`} /></svg>
    </AbsoluteFill>
  );
};
export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.65 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(5,8,12,${strength}) 100%)`, pointerEvents: "none" }} />
);

/** A photograph with a slow push-in and drift, the words' side darkened. */
export const Photo: React.FC<{ src: string; from?: number; to?: number; side?: "left" | "right" | "none"; dark?: number; x?: number }> = ({ src, from = 1.04, to = 1.16, side = "left", dark = 0.9, x = 0 }) => {
  const f = useCurrentFrame(); const { durationInFrames } = useVideoConfig();
  const k = interpolate(f, [0, durationInFrames], [0, 1], { extrapolateRight: "clamp" });
  const s = from + (to - from) * k;
  const shade = side === "none" ? `linear-gradient(0deg, rgba(8,11,16,.55), rgba(8,11,16,.15))`
    : `linear-gradient(${side === "left" ? 90 : 270}deg, rgba(8,11,16,${dark}) 0%, rgba(8,11,16,${dark * 0.82}) 32%, rgba(8,11,16,.2) 66%, rgba(8,11,16,.05) 100%)`;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: C.ink }}>
      <Img src={staticFile(`img/${src}`)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${s}) translateX(${x * k}px)` }} />
      <AbsoluteFill style={{ background: shade }} />
    </AbsoluteFill>
  );
};

/* ── type ───────────────────────────────────────────────────────────────────────────────────────────── */
export const Eyebrow: React.FC<{ children: React.ReactNode; at?: number; center?: boolean; color?: string }> = ({ children, at = 0, center, color = C.gold2 }) => {
  const p = useIn(at, 20);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18, justifyContent: center ? "center" : "flex-start", opacity: p, transform: `translateY(${(1 - p) * 10}px)` }}>
      <span style={{ width: 54 * p, height: 1, background: C.gold }} />
      <span style={{ fontFamily: sans, fontWeight: 600, fontSize: 19, letterSpacing: "0.32em", textTransform: "uppercase", color }}>{children}</span>
    </div>
  );
};
/** Words rise in one after another. Words wrapped in *asterisks* are set in gold italic. */
export const Words: React.FC<{ text: string; at?: number; step?: number; size?: number; center?: boolean; color?: string; weight?: number; font?: string; lh?: number; maxW?: number }> = ({ text, at = 0, step = 4, size = 92, center, color = C.cream, weight = 500, font = serif, lh = 1.06, maxW }) => {
  const f = useCurrentFrame();
  let it = false;
  const words = text.split(" ");
  return (
    <div style={{ fontFamily: font, fontWeight: weight, fontSize: size, lineHeight: lh, color, textAlign: center ? "center" : "left", maxWidth: maxW, letterSpacing: font === serif ? "-0.01em" : "-0.03em" }}>
      {words.map((w, i) => {
        if (w.startsWith("*")) it = true;
        const isIt = it; if (w.endsWith("*") || w.endsWith("*.") || w.endsWith("*,")) it = false;
        const clean = w.replace(/\*/g, "");
        const p = interpolate(f, [at + i * step, at + i * step + 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
        if (w === "/") return <br key={i} />;
        return <span key={i} style={{ display: "inline-block", marginRight: "0.24em", opacity: p, transform: `translateY(${(1 - p) * 26}px)`, filter: `blur(${(1 - p) * 6}px)`, fontStyle: isIt ? "italic" : "normal", color: isIt ? C.gold2 : undefined }}>{clean}</span>;
      })}
    </div>
  );
};
export const Line: React.FC<{ children: React.ReactNode; at?: number; size?: number; color?: string; center?: boolean; maxW?: number; font?: string; out?: number }> = ({ children, at = 0, size = 30, color = C.muted, center, maxW = 900, font = sans, out }) => {
  const f = useCurrentFrame();
  const p = useIn(at, 20);
  const o = out ? interpolate(f, [out - 14, out], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  return <div style={{ fontFamily: font, fontSize: size, lineHeight: 1.5, color, opacity: p * o, transform: `translateY(${(1 - p) * 14}px)`, textAlign: center ? "center" : "left", maxWidth: maxW, margin: center ? "0 auto" : undefined }}>{children}</div>;
};

/* ── lower third ────────────────────────────────────────────────────────────────────────────────────── */
export const LowerThird: React.FC<{ title: string; sub?: string; at?: number; out?: number; right?: boolean }> = ({ title, sub, at = 8, out, right }) => {
  const { durationInFrames } = useVideoConfig();
  const end = out ?? durationInFrames - 6;
  const p = useInOut(at, end, 18);
  const bar = useIn(at, 26);
  return (
    <div style={{ position: "absolute", bottom: 92, [right ? "right" : "left"]: 110, opacity: p, transform: `translateX(${(right ? 1 : -1) * (1 - p) * 40}px)`, display: "flex", gap: 22, alignItems: "stretch", flexDirection: right ? "row-reverse" : "row" }}>
      <div style={{ width: 4, background: `linear-gradient(${C.gold2}, ${C.gold})`, borderRadius: 4, transform: `scaleY(${bar})`, transformOrigin: "top" }} />
      <div style={{ padding: "16px 28px 18px", background: "rgba(10,14,20,.78)", backdropFilter: "blur(10px)", borderRadius: 14, border: `1px solid ${C.line}`, textAlign: right ? "right" : "left", boxShadow: "0 24px 60px -24px rgba(0,0,0,.8)" }}>
        <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 30, color: C.cream, letterSpacing: "-0.02em" }}>{title}</div>
        {sub && <div style={{ fontFamily: sans, fontSize: 21, color: C.gold2, marginTop: 4 }}>{sub}</div>}
      </div>
    </div>
  );
};

/** A gold-edged note card that floats in beside the app (a "callout"). */
export const Callout: React.FC<{ at: number; out?: number; x: number; y: number; w?: number; children: React.ReactNode; from?: "left" | "right" | "up" }> = ({ at, out, x, y, w = 520, children, from = "right" }) => {
  const { durationInFrames } = useVideoConfig();
  const p = useInOut(at, out ?? durationInFrames - 4, 16);
  const s = useSpring(at, 16);
  const dx = from === "right" ? 60 : from === "left" ? -60 : 0, dy = from === "up" ? 40 : 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: p, transform: `translate(${(1 - s) * dx}px, ${(1 - s) * dy}px) scale(${0.96 + 0.04 * s})`,
      background: "linear-gradient(160deg, rgba(23,31,46,.96), rgba(12,17,26,.96))", border: `1px solid ${C.line}`, borderRadius: 20, padding: "24px 28px",
      boxShadow: `0 40px 90px -30px rgba(0,0,0,.9), 0 0 0 1px rgba(255,255,255,.03), 0 0 60px -20px ${C.gold}55` }}>
      {children}
    </div>
  );
};

/* ── the app, in a floating frame ───────────────────────────────────────────────────────────────────── */
/** The recording of the app (public/clips/app.mp4), from `clipFrom` seconds, in a frame that eases in and
 *  slowly pushes closer. `focus` moves the frame's centre (in % of the frame) to look at part of the screen. */
export const AppFrame: React.FC<{ scale?: number; focus?: [number, number][]; zoom?: [number, number][]; skip?: number }> = ({ scale = 0.8, focus, zoom, skip = 0 }) => {
  const f = useCurrentFrame(); const { durationInFrames, fps } = useVideoConfig(); const s = useScene();
  const enter = spring({ frame: f, fps, config: { damping: 20, mass: 0.9 } });
  const z = zoom ? interpolate(f, zoom.map((k) => k[0]), zoom.map((k) => k[1]), { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease }) : 1 + 0.035 * (f / durationInFrames);
  const fx = focus ? interpolate(f, focus.map((k) => k[0]), focus.map((k) => k[1]), { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease }) : 0;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", perspective: 1800 }}>
      <div style={{ width: 1920 * scale, height: 1080 * scale, borderRadius: 22, overflow: "hidden", border: `1px solid ${C.line}`,
        boxShadow: `0 60px 140px -40px rgba(0,0,0,.95), 0 0 0 10px rgba(217,180,106,.05), 0 0 120px -50px ${C.gold}`,
        transform: `translateY(${(1 - enter) * 60}px) rotateX(${(1 - enter) * 10}deg) scale(${0.94 + 0.06 * enter})`, opacity: enter, background: "#f3f1ec" }}>
        <div style={{ width: "100%", height: "100%", transform: `scale(${z}) translateY(${fx}%)`, transformOrigin: "50% 30%" }}>
          <OffthreadVideo src={staticFile("clips/app.mp4")} startFrom={Math.round(((s.clipFrom ?? 0) + skip) * 30)} muted style={{ width: "100%", height: "100%" }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** A gold line that draws from 0 to its length. */
export const DrawLine: React.FC<{ x1: number; y1: number; x2: number; y2: number; at: number; len?: number; w?: number; color?: string; dash?: boolean }> = ({ x1, y1, x2, y2, at, len = 30, w = 2, color = C.gold2, dash }) => {
  const p = useIn(at, len);
  const L = Math.hypot(x2 - x1, y2 - y1);
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={w} strokeDasharray={dash ? "6 10" : `${L} ${L}`} strokeDashoffset={dash ? 0 : L * (1 - p)} opacity={dash ? p : 1} strokeLinecap="round" />;
};

/* ── coloured cards (2026-12-17) ────────────────────────────────────────────────────────────────────── */
/** A card in one of the palette colours (`P`), springing in from a side. Light face, dark ink: it stands off the navy. */
export const Tile: React.FC<{ hue?: Hue; at: number; out?: number; from?: "left" | "right" | "up" | "down" | "zoom"; style?: React.CSSProperties; children: React.ReactNode; glow?: boolean }> = ({ hue = "paper", at, out, from = "right", style, children, glow }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const s = spring({ frame: f - at, fps, config: { damping: 14, mass: 0.8 } });
  const o = out != null ? interpolate(f, [out - 10, out], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  const d = 1 - s;
  const tr = from === "left" ? `translateX(${-d * 260}px)` : from === "right" ? `translateX(${d * 260}px)` : from === "up" ? `translateY(${-d * 160}px)` : from === "down" ? `translateY(${d * 160}px)` : `scale(${0.5 + 0.5 * s})`;
  const c = P[hue];
  return (
    <div style={{ position: "absolute", opacity: Math.min(1, s * 1.6) * o, transform: `${tr} rotate(${d * (from === "left" ? -4 : 4)}deg)`, background: `linear-gradient(160deg, ${c.face}, ${c.face}e6)`, color: c.ink,
      borderRadius: 18, border: `2px solid ${c.edge}`, boxShadow: `0 26px 60px -24px rgba(0,0,0,.85)${glow ? `, 0 0 70px -10px ${c.face}` : ""}`, ...style }}>
      {children}
    </div>
  );
};
export const hueOf = (h: Hue) => P[h];

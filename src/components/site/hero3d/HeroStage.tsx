import { useEffect, useRef, useState } from "react";

/*
 * A 3D piece on the home page (owner's choice, 2026-12-15): "living" beside the hero, "lab" beside
 * "Why it was built", "codex" (the Exploded Codex) in the timeline's Today panel. three.js loads only here, in its own chunk, once the piece is near the screen.
 */

export type HeroConcept = "lab" | "living" | "codex";

const LOAD = {
  lab: () => import("./lab"),
  living: () => import("./living"),
  codex: () => import("./codex"),
} as const;

function webgl() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}

export default function HeroStage({ concept, label, className = "" }: { concept: HeroConcept; label: string; className?: string }) {
  const gl = useRef<HTMLDivElement>(null), ov = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "none">("loading");

  useEffect(() => {
    const el = gl.current, overlay = ov.current;
    if (!el || !overlay) return;
    if (!webgl()) { setState("none"); return; }
    setState("loading");
    let gone = false, m: { dispose: () => void } | undefined;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.matchMedia("(max-width: 760px)").matches;
    // the page textures are set in EB Garamond / Cormorant; wait briefly for them so the canvas doesn't use a fallback
    const fonts = Promise.race([
      Promise.all(['400 30px "EB Garamond"', 'italic 400 30px "Cormorant Garamond"', '500 30px "Cormorant Garamond"', '600 20px Manrope', '500 30px "EB Garamond"'].map((f) => document.fonts?.load(f, "Ἐν ἀρχῇ Word"))),
      new Promise((r) => setTimeout(r, 1800)),
    ]);
    const start = () => Promise.all([LOAD[concept](), fonts]).then(([mod]) => {
      if (gone) return;
      m = mod.mount({ el, overlay, reduce, small });
      setState("ready");
    }).catch(() => !gone && setState("none"));
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); start(); } }, { rootMargin: "400px" });
    io.observe(el);
    return () => { gone = true; io.disconnect(); m?.dispose(); };
  }, [concept]);

  return (
    <div className={`s-h3d ${state} ${className}`} data-concept={concept} role="img" aria-label={label}>
      <div className="s-h3d-gl" ref={gl} />
      <div className="s-h3d-ov" ref={ov} />
    </div>
  );
}

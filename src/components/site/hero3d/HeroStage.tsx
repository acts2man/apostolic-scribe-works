import { useEffect, useRef, useState } from "react";

/*
 * The right-hand side of the home-page hero: one of three 3D concepts (preview for the owner to
 * choose from, 2026-12-15). three.js loads only here, in its own chunk, after the page has painted.
 */

export type HeroConcept = "codex" | "lab" | "living";

export const HERO_CONCEPTS: { id: HeroConcept; n: string; name: string; caption: string }[] = [
  { id: "codex", n: "1", name: "The Exploded Codex", caption: "The Bible comes apart into see-through layers. Each thread is a real cross-reference in the library, from the Old Testament to the New." },
  { id: "lab", n: "2", name: "The Scriptorium Lab", caption: "A scan rises through John 1:1 and each layer of a study lifts off and names itself: the text, the Greek, the cross-references, your notes, the message." },
  { id: "living", n: "3", name: "The Living Word", caption: "The pages dissolve into 31,102 points of light, one for every verse, Genesis at the top and Revelation at the base. Arcs are the strongest cross-reference links." },
];

const LOAD = {
  codex: () => import("./codex"),
  lab: () => import("./lab"),
  living: () => import("./living"),
} as const;

function webgl() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}

export default function HeroStage({ concept }: { concept: HeroConcept }) {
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
    Promise.all([LOAD[concept](), fonts]).then(([mod]) => {
      if (gone) return;
      m = mod.mount({ el, overlay, reduce, small });
      setState("ready");
    }).catch(() => !gone && setState("none"));
    return () => { gone = true; m?.dispose(); };
  }, [concept]);

  return (
    <div className={`s-h3d ${state}`} data-concept={concept}>
      <div className="s-h3d-gl" ref={gl} />
      <div className="s-h3d-ov" ref={ov} />
    </div>
  );
}

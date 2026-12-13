import { useEffect, useRef } from "react";
import { ARC_PAIRS, BOOK_CHAPTERS } from "@/data/crossRefArcs";

/**
 * The Bible drawn as one line, Genesis on the left and Revelation on the
 * right, with an arc for each of the 1,000 strongest chapter-to-chapter links
 * in the cross-reference table. The data is real (see crossRefArcs.ts).
 */
const TOTAL = 1189;
const OT_END = 929;
const STARTS: number[] = [];
{ let acc = 0; for (const [, n] of BOOK_CHAPTERS) { STARTS.push(acc); acc += n; } }
const bookAt = (ch: number) => { let i = 0; while (i < STARTS.length - 1 && STARTS[i + 1] <= ch) i++; return i; };
const ARCS = ARC_PAIRS.map(([a, b], rank) => ({ a, b, rank, ba: bookAt(a), bb: bookAt(b), kind: b < OT_END ? 0 : a >= OT_END ? 2 : 1 }));
const BOOK_LINKS = BOOK_CHAPTERS.map((_, i) => ARCS.filter((x) => x.ba === i || x.bb === i).length);
// The order the arcs are drawn in: left to right, the way the book is read.
const ORDER = ARCS.map((_, i) => i).sort((p, q) => ARCS[p].a - ARCS[q].a || ARCS[p].b - ARCS[q].b);
const DELAY = new Float32Array(ARCS.length); ORDER.forEach((idx, pos) => { DELAY[idx] = (pos / ARCS.length) * 0.72; });
const RGB = ["201,170,113", "240,226,188", "150,175,214"]; // within the Old Testament, between the Testaments, within the New
const LABELS_WIDE = ["Genesis", "Deuteronomy", "Psalms", "Isaiah", "Ezekiel", "Matthew", "Acts"];
const LABELS_NARROW = ["Genesis", "Psalms", "Isaiah", "Matthew"];

export default function ArcField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current, tip = tipRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, dpr = 1, baseY = 0, raf = 0, visible = true, started = 0, done = reduce, hover = -1;
    let cache: HTMLCanvasElement | null = null;
    const sparks = Array.from({ length: 7 }, () => ({ i: Math.floor(Math.random() * 320), p: Math.random(), v: 0.16 + Math.random() * 0.2 }));

    const x = (ch: number) => 1 + ((ch + 0.5) / TOTAL) * (W - 2);
    const geom = (arc: (typeof ARCS)[number]) => {
      const x1 = x(arc.a), x2 = x(arc.b), rx = (x2 - x1) / 2;
      return { cx: (x1 + x2) / 2, rx, ry: Math.pow(rx / (W / 2), 0.7) * (baseY - 8) };
    };
    const stroke = (c: CanvasRenderingContext2D, arc: (typeof ARCS)[number], p: number, alpha: number, width: number) => {
      const g = geom(arc);
      c.beginPath(); c.ellipse(g.cx, baseY, g.rx, g.ry, 0, Math.PI, Math.PI + Math.PI * p);
      c.strokeStyle = `rgba(${RGB[arc.kind]},${alpha})`; c.lineWidth = width; c.stroke();
    };
    const alphaOf = (rank: number) => 0.5 - 0.4 * (rank / ARCS.length);
    const widthOf = (rank: number) => 1.15 - 0.6 * (rank / ARCS.length);

    const strip = (c: CanvasRenderingContext2D) => {
      c.font = "600 10.5px Manrope, system-ui, sans-serif"; c.textBaseline = "top";
      const labels = W >= 760 ? LABELS_WIDE : LABELS_NARROW;
      const lastStart = W - 1 - c.measureText("Revelation").width - 10;   // keep clear of the label at the far right
      let free = 0;                                                        // where the previous label ended
      BOOK_CHAPTERS.forEach(([name, n], i) => {
        const x1 = 1 + (STARTS[i] / TOTAL) * (W - 2), x2 = 1 + ((STARTS[i] + n) / TOTAL) * (W - 2);
        const nt = STARTS[i] >= OT_END;
        c.fillStyle = i === hover ? "rgba(230,207,156,1)" : nt ? `rgba(150,175,214,${i % 2 ? 0.5 : 0.28})` : `rgba(201,170,113,${i % 2 ? 0.55 : 0.3})`;
        c.fillRect(x1, baseY + 3, Math.max(1, x2 - x1 - 0.6), 3);
        if (!labels.includes(name)) return;
        const w = c.measureText(name).width;
        if (x1 < free || x1 + w > lastStart) return;
        c.fillStyle = "rgba(135,141,152,.95)"; c.textAlign = "left"; c.fillText(name, x1, baseY + 13); free = x1 + w + 10;
      });
      c.fillStyle = "rgba(135,141,152,.95)"; c.textAlign = "right"; c.fillText("Revelation", W - 1, baseY + 13);
    };

    const buildCache = () => {
      cache = document.createElement("canvas"); cache.width = canvas.width; cache.height = canvas.height;
      const c = cache.getContext("2d")!; c.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (let i = ARCS.length - 1; i >= 0; i--) stroke(c, ARCS[i], 1, alphaOf(i), widthOf(i));
    };

    const frame = (now: number) => {
      raf = 0;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      if (!done) {
        if (!started) started = now;
        const t = Math.min(1, (now - started) / 5200);
        for (let i = ARCS.length - 1; i >= 0; i--) {
          const p = Math.min(1, Math.max(0, (t - DELAY[i]) / 0.28));
          if (p > 0) stroke(ctx, ARCS[i], 1 - Math.pow(1 - p, 3), alphaOf(i), widthOf(i));
        }
        if (t >= 1) { done = true; buildCache(); }
      } else {
        if (!cache) buildCache();
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = hover >= 0 ? 0.22 : 1; ctx.drawImage(cache!, 0, 0); ctx.restore();
        if (hover >= 0) for (const arc of ARCS) if (arc.ba === hover || arc.bb === hover) stroke(ctx, arc, 1, 0.85, 1.1);
        if (!reduce && hover < 0) {
          for (const s of sparks) {
            s.p += s.v / 60; if (s.p > 1) { s.p = 0; s.i = Math.floor(Math.random() * 320); s.v = 0.16 + Math.random() * 0.2; }
            const g = geom(ARCS[s.i]), ang = Math.PI + Math.PI * s.p, px = g.cx + g.rx * Math.cos(ang), py = baseY + g.ry * Math.sin(ang);
            const fade = Math.sin(Math.PI * s.p);
            const glow = ctx.createRadialGradient(px, py, 0, px, py, 9); glow.addColorStop(0, `rgba(255,240,205,${0.9 * fade})`); glow.addColorStop(1, "rgba(255,240,205,0)");
            ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      strip(ctx);
      if (visible && (!done || (!reduce && hover < 0))) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

    const size = () => {
      const r = canvas.getBoundingClientRect();
      if (!r.width) return;
      dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; baseY = H - 32;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); cache = null; kick();
    };
    const ro = new ResizeObserver(size); ro.observe(canvas); size();
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }, { threshold: 0.02 }); io.observe(canvas);

    const move = (e: PointerEvent) => {
      if (!done) return;
      const r = canvas.getBoundingClientRect(), px = e.clientX - r.left;
      const b = bookAt(Math.min(TOTAL - 1, Math.max(0, Math.floor(((px - 1) / (W - 2)) * TOTAL))));
      if (b !== hover) { hover = b; kick(); }
      if (tip) {
        tip.replaceChildren(Object.assign(document.createElement("b"), { textContent: BOOK_CHAPTERS[b][0] }), document.createTextNode(BOOK_LINKS[b] === 1 ? "1 of these links" : `${BOOK_LINKS[b]} of these links`));
        tip.style.left = `${Math.min(W - 90, Math.max(90, px))}px`; tip.classList.add("on");
      }
    };
    const leave = () => { hover = -1; tip?.classList.remove("on"); kick(); };
    canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerdown", move);
    canvas.addEventListener("pointerleave", leave); canvas.addEventListener("pointercancel", leave);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); canvas.removeEventListener("pointermove", move); canvas.removeEventListener("pointerdown", move); canvas.removeEventListener("pointerleave", leave); canvas.removeEventListener("pointercancel", leave); };
  }, []);

  return (
    <div className="s-arcs">
      <canvas ref={canvasRef} role="img" aria-label="The Bible drawn as a line from Genesis to Revelation, with an arc for each of the one thousand strongest chapter-to-chapter cross-references in the Ministry OS library." />
      <div className="s-arcs-tip" ref={tipRef} aria-hidden="true" />
    </div>
  );
}

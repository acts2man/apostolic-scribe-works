// The scenes of "What is MinistryOS", one per narration line (scripts/tutorials/film.cjs). Each times its motion
// to the words with useCue(phrase). Facts and quotations: see the header of film.cjs.
import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, P, read, sans, serif, type Hue } from "./theme";
import { AppFrame, Backdrop, Callout, DrawLine, Eyebrow, Line, LowerThird, Photo, Tile, Vignette, Words, ease, useCue, useIn, useInOut, useSpring } from "./kit";

const Pad: React.FC<{ children: React.ReactNode; x?: number; y?: number; center?: boolean; w?: number }> = ({ children, x = 150, y = 0, center, w = 1100 }) => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: center ? "center" : "flex-start", padding: center ? 0 : `0 0 0 ${x}px`, transform: `translateY(${y}px)` }}>
    <div style={{ display: "grid", gap: 30, maxWidth: w, textAlign: center ? "center" : "left", justifyItems: center ? "center" : "start" }}>{children}</div>
  </AbsoluteFill>
);

/** Holds part of a scene on screen from `a` to `b` (frames), sliding in from `dir` and out the other way. */
const Stage: React.FC<{ a: number; b?: number; dir?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ a, b, dir = 1, children, style }) => {
  const f = useCurrentFrame();
  const i = interpolate(f, [a, a + 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  const o = b == null ? 0 : interpolate(f, [b - 12, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  if (f < a - 1 || (b != null && f > b + 1)) return null;
  return <AbsoluteFill style={{ opacity: Math.min(i, 1 - o), transform: `translateX(${(1 - i) * dir * 140 - o * dir * 160}px)`, ...style }}>{children}</AbsoluteFill>;
};
const typed = (text: string, f: number, at: number, cps = 1.6) => text.slice(0, Math.max(0, Math.floor((f - at) * cps)));
/* ── 1 · welcome (rebuilt 2026-12-17, third round: straight into it, the concern named and answered) ───────── */
const CONCERNS: [string, string, string][] = [
  ["drift from Scripture", "Will it drift from Scripture?", "Grounded in the King James text"],
  ["put words in their mouth", "Will it put words in my mouth?", "No opinions of its own"],
  ["replace the work", "Will it replace my calling?", "It never takes your place"],
];
const ANSWER_AT = ["grounded in the King James", "no opinions of its own", "never take your place"];
const Open: React.FC = () => {
  const cue = useCue(); const f = useCurrentFrame();
  const talk = cue("Let’s talk honestly"), many = cue("Many believers"), truth = cue("But the truth is this"), will = cue("What it will do");
  return (
    <AbsoluteFill>
      {/* welcome */}
      <Stage a={0} b={many + 4}>
        <Photo src="open-word.jpg" side="left" dark={0.9} from={1.06} to={1.16} />
        <Pad>
          <Eyebrow at={2}>An overview of MinistryOS</Eyebrow>
          <div style={{ position: "relative", height: 260 }}>
            <div style={{ position: "absolute", opacity: interpolate(f, [talk - 10, talk], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
              <Words at={4} step={4} size={150} text="*Welcome.*" />
            </div>
            <div style={{ position: "absolute", top: 10, width: 1300 }}><Words at={talk - 2} step={4} size={88} text="Let’s talk honestly about / *artificial intelligence.*" /></div>
          </div>
        </Pad>
      </Stage>
      {/* the concern, then the answer */}
      <Stage a={many} b={will + 6} dir={-1}>
        <Backdrop glow={[50, 30]} motes={20}>
          <div style={{ position: "absolute", top: 120, left: 0, right: 0, display: "grid", justifyItems: "center", gap: 18 }}>
            <div style={{ opacity: interpolate(f, [truth - 8, truth], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
              <Eyebrow center at={many}>The real concern</Eyebrow>
            </div>
            <div style={{ position: "absolute", top: 0 }}><Eyebrow center at={truth}>The truth</Eyebrow></div>
            <div style={{ height: 110, display: "grid", placeItems: "center" }}>
              {f < truth ? <Words center at={many + 2} step={4} size={70} text="Many believers *worry.*" />
                : <Words center at={truth + 2} step={4} size={70} text="Engineered to stay *inside Scripture.*" />}
            </div>
          </div>
          {CONCERNS.map(([k, q, a], i) => {
            const at = cue(k, -6), flip = cue(ANSWER_AT[i], -8);
            const ang = interpolate(f, [flip, flip + 14], [0, 180], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
            const back = ang > 90; const c = back ? P.amber : P.paper;  // owner, 2026-12-17: questions white, answers gold
            return (
              <Tile key={q} hue="paper" at={at} from="down" style={{ left: 150 + i * 560, top: 470, width: 500, height: 300, padding: 0, background: "transparent", border: "none", boxShadow: "none" }}>
                <div style={{ position: "absolute", inset: 0, borderRadius: 20, background: c.face, border: `3px solid ${c.edge}`, color: c.ink, transform: `scaleX(${Math.max(0.02, Math.abs(Math.cos((ang * Math.PI) / 180)))})`,
                  boxShadow: `0 30px 60px -24px rgba(0,0,0,.85), 0 0 60px -14px ${c.face}`, display: "grid", alignContent: "center", justifyItems: "center", gap: 18, padding: "0 30px", textAlign: "center" }}>
                  <div style={{ width: 70, height: 70, borderRadius: 70, background: c.ink, color: c.face, display: "grid", placeItems: "center", fontFamily: sans, fontWeight: 800, fontSize: 40 }}>{back ? "✓" : "?"}</div>
                  <div style={{ fontFamily: serif, fontWeight: 700, fontSize: 44, lineHeight: 1.05 }}>{back ? a : q}</div>
                </div>
              </Tile>
            );
          })}
        </Backdrop>
      </Stage>
      {/* what it will do */}
      <Stage a={will}>
        <Backdrop glow={[50, 50]} motes={40}>
          <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
            {[0, 1, 2, 3].map((k) => {
              const t = ((f - will) / 50 + k / 4) % 1;
              return f > will ? <circle key={k} cx={960} cy={540} r={120 + t * 760} fill="none" stroke={[P.amber.face, P.teal.face, P.sky.face, P.violet.face][k]} strokeWidth={3} opacity={(1 - t) * 0.6} /> : null;
            })}
          </svg>
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
            <Words center at={will + 2} step={4} size={104} text="Deeper into the Word / *than you’ve ever gone.*" />
          </AbsoluteFill>
        </Backdrop>
      </Stage>
      <Vignette strength={0.5} />
    </AbsoluteFill>
  );
};

/* ── 2 · the questions ────────────────────────────────────────────────────────────────────────────────── */
const QUESTIONS: [string, string][] = [
  ["Will it replace the work", "Will it replace the work God called me to do?"],
  ["Will it drift", "Will it drift from the truth of Scripture?"],
  ["Will it put words", "Will it put words in my mouth that aren’t mine?"],
  ["Can I even trust", "Can I even trust what it tells me?"],
];
const Questions: React.FC = () => {
  const cue = useCue(); const f = useCurrentFrame();
  const at = QUESTIONS.map(([k]) => cue(k, -4));
  const fair = cue("Those are fair questions");
  return (
    <Backdrop glow={[50, 45]}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "relative", width: 1300, height: 620 }}>
          {QUESTIONS.map(([, q], i) => {
            const shown = interpolate(f, [at[i], at[i] + 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
            const later = at.filter((a, j) => j > i && f > a).length;
            const done = interpolate(f, [fair, fair + 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            const y = 300 - 30 + i * 0 - later * 92 + (1 - shown) * 60 - done * 40;
            return (
              <div key={i} style={{ position: "absolute", left: 0, right: 0, top: y + i * 92, textAlign: "center", opacity: shown * (1 - later * 0.28) * (1 - done * 0.55),
                fontFamily: serif, fontSize: later ? 46 : 62, fontStyle: "italic", color: later ? C.muted : C.cream, transition: "none", filter: `blur(${later * 0.6}px)` }}>
                {q}
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 150 }}>
        <Words center at={fair + 6} size={64} text="Fair questions. *Straight answers.*" />
      </AbsoluteFill>
      <Vignette />
    </Backdrop>
  );
};

/* ── 3 · the surface (rebuilt 2026-12-17: a new beat with every sentence, nothing left standing still) ── */
const Surface: React.FC = () => {
  const cue = useCue(); const f = useCurrentFrame();
  const q = cue("a quick question"), ans = cue("a quick answer"), but = cue("But engineered"), below = cue("below the surface");
  const Q = "What does John 3:16 mean?", A = "It’s about God’s love for the world.";
  const layers: [string, string, Hue][] = [["into the text", "The text", "amber"], ["the original words", "The original words", "teal"], ["the context", "The context", "sky"], ["the whole counsel", "The whole counsel of Scripture", "violet"]];
  const depth = interpolate(f, [below, cue("the whole counsel") + 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  return (
    <Backdrop glow={[50, 40]} motes={24}>
      {/* the surface: a quick question, a quick answer */}
      <Stage a={0} b={but + 8}>
        <div style={{ position: "absolute", left: 150, top: 300, width: 760, display: "grid", gap: 26 }}>
          <Eyebrow at={2}>The surface</Eyebrow>
          <Words at={2} step={4} size={80} text="Most people have only / *seen the surface.*" />
          <Line at={q} size={32} color={C.cream}>A quick question. A quick answer.</Line>
        </div>
        <Tile hue="paper" at={8} style={{ left: 1040, top: 220, width: 720, padding: "26px 30px 30px" }}>
          <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 20, letterSpacing: ".18em", color: P.paper.sub }}>ASK ANYTHING</div>
          <div style={{ marginTop: 20, marginLeft: 120, padding: "18px 24px", borderRadius: "22px 22px 6px 22px", background: P.teal.face, color: P.teal.ink, fontFamily: sans, fontWeight: 600, fontSize: 30, minHeight: 44, opacity: f >= q - 10 ? 1 : 0 }}>{typed(Q, f, q - 10, 2)}</div>
          <div style={{ marginTop: 18, marginRight: 80, padding: "18px 24px", borderRadius: "22px 22px 22px 6px", background: "#fff", border: `2px solid ${P.paper.edge}`, color: P.paper.ink, fontFamily: sans, fontSize: 30, minHeight: 44, opacity: f >= ans ? 1 : 0 }}>{typed(A, f, ans, 3)}</div>
          <div style={{ marginTop: 14, fontFamily: sans, fontSize: 20, color: P.paper.sub, opacity: useIn(ans + 16, 10) }}>Answered in a second. Nothing underneath it.</div>
        </Tile>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          {[0, 1, 2].map((k) => {
            const y = 790 + k * 26; const pts = Array.from({ length: 49 }, (_, i) => `${i * 40},${y + Math.sin(i / 3 + f / 9 + k) * (10 - k * 2)}`).join(" ");
            return <polyline key={k} points={pts} fill="none" stroke={[P.teal.face, P.sky.face, P.violet.face][k]} strokeWidth={3 - k * 0.6} opacity={(0.8 - k * 0.2) * useIn(0, 20)} />;
          })}
        </svg>
      </Stage>
      {/* below the surface */}
      <Stage a={but} dir={-1}>
        <div style={{ position: "absolute", left: 150, top: 330, width: 780, display: "grid", gap: 26 }}>
          <Eyebrow at={but + 2}>Below the surface</Eyebrow>
          <Words at={but + 2} step={4} size={84} text="Engineered carefully, / *for one purpose.*" />
        </div>
        {layers.map(([k, t, h], i) => (
          <Tile key={t} hue={h} at={cue(k, -8)} from={i % 2 ? "left" : "right"} style={{ left: 1000 + i * 34, top: 200 + i * 170, width: 700 - i * 68, padding: "26px 30px" }}>
            <div style={{ fontFamily: serif, fontWeight: 600, fontSize: 44 }}>{t}</div>
          </Tile>
        ))}
        <div style={{ position: "absolute", right: 70, top: 200, height: 680, width: 4, borderRadius: 4, background: "rgba(255,255,255,.12)" }}>
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: `${depth * 100}%`, borderRadius: 4, background: `linear-gradient(${P.amber.face}, ${P.violet.face})` }} />
          <div style={{ position: "absolute", left: -16, top: `calc(${depth * 100}% - 18px)`, width: 36, height: 36, borderRadius: 36, background: P.violet.face, boxShadow: `0 0 26px ${P.violet.face}` }} />
          <div style={{ position: "absolute", top: -46, left: -40, fontFamily: sans, fontWeight: 700, fontSize: 18, letterSpacing: ".3em", color: C.muted }}>DEPTH</div>
        </div>
      </Stage>
      <Vignette />
    </Backdrop>
  );
};

/* ── 4 · not the first tool: the road ─────────────────────────────────────────────────────────────────── */
export const ERAS: { id: string; year: string; title: string; line: string; img: string; num: number }[] = [
  { id: "era1455", year: "c. 1455", num: 1455, title: "The printing press", line: "Scripture moves from the lectern into the home.", img: "timeline-1455.jpg" },
  { id: "era1611", year: "1611", num: 1611, title: "The King James Version", line: "A Bible in the common tongue, made to be read aloud.", img: "timeline-1611.jpg" },
  { id: "era1737", year: "1737", num: 1737, title: "Cruden’s Concordance", line: "Every place a word appears, indexed by hand.", img: "timeline-1737.jpg" },
  { id: "era1890", year: "1890", num: 1890, title: "Strong’s Concordance", line: "Bible dictionaries, and every word tied to its Hebrew or Greek.", img: "timeline-1890.jpg" },
  { id: "era1908", year: "1908", num: 1908, title: "The chain-reference Bible", line: "Notes and chains of references in the margin.", img: "timeline-1908.jpg" },
  { id: "era1980", year: "1980s", num: 1980, title: "The computer and the internet", line: "An evening’s search in a second. And a thousand opinions.", img: "timeline-1980s.jpg" },
  { id: "era2008", year: "2008", num: 2008, title: "Bible apps", line: "The whole text, in many translations, in your pocket.", img: "timeline-2008.jpg" },
];
const RoadStrip: React.FC<{ active: number; at?: number }> = ({ active, at = 0 }) => {
  const p = useIn(at, 24); const f = useCurrentFrame();
  const W = 1500, x0 = 210, n = ERAS.length + 1;
  const prog = interpolate(f, [at, at + 40], [Math.max(0, active - 1) / (n - 1), active / (n - 1)], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  return (
    <div style={{ position: "absolute", left: x0, bottom: 70, width: W, height: 70, opacity: p }}>
      <div style={{ position: "absolute", top: 18, left: 0, right: 0, height: 2, background: "rgba(255,255,255,.14)" }} />
      <div style={{ position: "absolute", top: 18, left: 0, width: `${prog * 100}%`, height: 2, background: C.gold2, boxShadow: `0 0 12px ${C.gold}` }} />
      {[...ERAS.map((e) => e.year), "Today"].map((y, i) => (
        <div key={y} style={{ position: "absolute", left: `${(i / (n - 1)) * 100}%`, top: 10, transform: "translateX(-50%)", textAlign: "center" }}>
          <div style={{ width: i === active ? 18 : 12, height: i === active ? 18 : 12, margin: "0 auto", marginTop: i === active ? -1 : 2, borderRadius: 20, background: i <= active ? C.gold2 : "#3a465c", boxShadow: i === active ? `0 0 18px ${C.gold}` : "none" }} />
          <div style={{ marginTop: 10, fontFamily: sans, fontSize: 17, fontWeight: i === active ? 700 : 500, color: i === active ? C.cream : C.dim, letterSpacing: "0.04em" }}>{y}</div>
        </div>
      ))}
    </div>
  );
};
const ERA_HUE: Hue[] = ["amber", "coral", "teal", "violet", "green", "sky", "amber"];
/** Two columns of the road's pictures, drifting past in opposite directions (2026-12-17: keep it moving). */
const Reel: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame(); const p = useIn(at, 24);
  const col = (k: number) => {
    const items = k ? [...ERAS].reverse() : ERAS; const step = 330;
    const off = (f * (k ? 3.2 : 4.2)) % (step * items.length);
    return (
      <div key={k} style={{ position: "absolute", left: 1010 + k * 470, top: 0, width: 430, height: 1080, overflow: "visible" }}>
        {[...items, ...items, ...items].map((e, i) => {
          const y = k ? -step * items.length + i * step + off - 200 : i * step - off - 80;
          if (y < -360 || y > 1120) return null;
          const h = ERA_HUE[ERAS.indexOf(e)];
          return (
            <div key={i} style={{ position: "absolute", top: y, left: 0, width: 430, height: 290, borderRadius: 16, overflow: "hidden", border: `3px solid ${P[h].face}`, boxShadow: "0 30px 60px -24px rgba(0,0,0,.9)" }}>
              <Img src={staticFile(`img/${e.img}`)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              <div style={{ position: "absolute", left: 14, bottom: 14, padding: "6px 14px", borderRadius: 999, background: P[h].face, color: P[h].ink, fontFamily: sans, fontWeight: 800, fontSize: 22 }}>{e.year}</div>
            </div>
          );
        })}
      </div>
    );
  };
  return <AbsoluteFill style={{ opacity: p, transform: `perspective(1600px) rotateY(-14deg) translateX(${(1 - p) * 200}px)` }}>{col(0)}{col(1)}</AbsoluteFill>;
};
const NotFirst: React.FC = () => {
  const cue = useCue();
  return (
    <Backdrop glow={[30, 45]}>
      <Reel at={0} />
      <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(11,16,24,.92) 0%, rgba(11,16,24,.75) 45%, rgba(11,16,24,0) 62%)" }} />
      <Pad y={-60} w={900}>
        <Eyebrow at={4}>The long road</Eyebrow>
        <Words at={12} step={5} size={84} text="This isn’t the first tool. / *It’s the next one.*" />
        <Line at={cue("Every serious student")} size={32} maxW={760}>Every serious student of Scripture, in every generation, has reached for one.</Line>
      </Pad>
      <RoadStrip active={0} at={cue("Every serious")} />
    </Backdrop>
  );
};
const Era: React.FC<{ i: number }> = ({ i }) => {
  const e = ERAS[i]; const f = useCurrentFrame();
  const prev = i === 0 ? 1400 : ERAS[i - 1].num;
  const n = Math.round(interpolate(f, [4, 40], [prev, e.num], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease }));
  const yearText = e.year.startsWith("c.") ? `c. ${n}` : e.year.endsWith("s") ? `${n}s` : `${n}`;
  return (
    <AbsoluteFill>
      <Photo src={e.img} side="left" x={-40} />
      <Pad y={-40}>
        <div style={{ fontFamily: serif, fontWeight: 500, fontSize: 168, lineHeight: 0.9, color: C.gold2, opacity: useIn(0, 14), letterSpacing: "-0.02em" }}>{yearText}</div>
        <Words at={14} step={4} size={74} text={e.title} />
        <Line at={30} size={30} color="#d6cfc2" maxW={720}>{e.line}</Line>
      </Pad>
      <RoadStrip active={i} at={0} />
      <Vignette strength={0.5} />
    </AbsoluteFill>
  );
};

/* ── 12 · the point ───────────────────────────────────────────────────────────────────────────────────── */
const Point: React.FC = () => {
  const cue = useCue();
  return (
    <Backdrop glow={[50, 50]}>
      <Pad center w={1700}>
        <Words center at={6} step={5} size={84} text="Not one of them replaced the Word." />
        <Words center at={cue("Every one of them")} step={5} size={84} text="*Every one of them opened it.*" />
        <Line center at={cue("more completely")} size={30} maxW={900}>Drawing out the revelation that is already there, more completely, and more clearly.</Line>
      </Pad>
      <RoadStrip active={7} at={cue("Every one of them")} />
    </Backdrop>
  );
};

/* ── 13 · today ───────────────────────────────────────────────────────────────────────────────────────── */
const Today: React.FC = () => {
  const cue = useCue();
  const a = cue("a fixed reference"), b = cue("Artificial intelligence");
  return (
    <AbsoluteFill>
      <Photo src="timeline-today.jpg" side="left" dark={0.94} />
      <Pad y={-30}>
        <div style={{ fontFamily: serif, fontSize: 150, lineHeight: 0.9, color: C.gold2, opacity: useIn(0, 16) }}>Today</div>
        <Words at={12} step={5} size={72} text="A new kind of tool." />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22, marginTop: 10, width: 980 }}>
          {[[a, "Every tool before it", "A fixed reference. A book that waits for you to look something up."], [b, "Engineered intelligence", "It researches on your behalf."]].map(([at, t, d], i) => {
            const p = useIn(at as number, 20);
            const c = i ? P.amber : P.paper;
            return <div key={i} style={{ opacity: p, transform: `translateX(${(1 - p) * (i ? 120 : -120)}px)`, padding: "26px 28px", borderRadius: 18, border: `2px solid ${c.edge}`, background: c.face, boxShadow: i ? `0 0 70px -10px ${P.amber.face}` : "0 20px 50px -20px rgba(0,0,0,.8)" }}>
              <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 28, color: c.ink }}>{t as string}</div>
              <div style={{ fontFamily: sans, fontWeight: 500, fontSize: 24, color: c.sub, marginTop: 8, lineHeight: 1.45 }}>{d as string}</div>
            </div>;
          })}
        </div>
      </Pad>
      <RoadStrip active={7} at={0} />
    </AbsoluteFill>
  );
};

/* ── 14 · all in one (rebuilt 2026-12-17: colour, motion, and no logo until the very end) ────────────────── */
/** A point on the cubic Bézier from p0 to p3 (for the pulses that travel along a drawn line). */
const bez = (t: number, p0: number[], p1: number[], p2: number[], p3: number[]) => [0, 1].map((k) => (1 - t) ** 3 * p0[k] + 3 * (1 - t) ** 2 * t * p1[k] + 3 * (1 - t) * t ** 2 * p2[k] + t ** 3 * p3[k]);
const TOOLS: { k: string; t: string; d: string; g: string; hue: Hue; x: number; y: number; from: "left" | "right" | "up" | "down" }[] = [
  { k: "the dictionary", t: "The dictionary", d: "What a word means", g: "Aa", hue: "amber", x: 110, y: 110, from: "left" },
  { k: "the concordance", t: "The concordance", d: "Where else it is written", g: "≡", hue: "teal", x: 1430, y: 110, from: "right" },
  { k: "the study Bible", t: "The study Bible", d: "Notes in the margin", g: "✎", hue: "coral", x: 110, y: 640, from: "left" },
  { k: "Greek and the Hebrew", t: "Greek & Hebrew", d: "The word before it was English", g: "αβ", hue: "violet", x: 1430, y: 640, from: "right" },
  { k: "cross-references", t: "Cross-references", d: "Scripture speaking to Scripture", g: "⇄", hue: "sky", x: 770, y: 830, from: "down" },
];
const AllInOne: React.FC = () => {
  const cue = useCue(); const f = useCurrentFrame();
  const join = cue("all working together"), once = cue("at once"), clar = cue("with a clarity");
  const lines = useIn(join, 26);
  const lit = (at: number) => interpolate(f, [at, at + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const card = { x: 560, y: 310, w: 800, h: 390 };
  const anchor = (t: (typeof TOOLS)[number]) => [t.x + 190, t.y + 70];
  const W = (w: string, hue: Hue, at: number) => <span style={{ boxShadow: `inset 0 -${Math.round(lit(at) * 12)}px 0 ${P[hue].face}`, borderRadius: 3 }}>{w}</span>;
  return (
    <Backdrop glow={[50, 50]}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {TOOLS.map((t, i) => {
          const a = anchor(t), b = [card.x + card.w / 2 + (a[0] < 960 ? -230 : a[0] > 1100 ? 230 : 0), a[1] < 500 ? card.y : card.y + card.h];
          const c1 = [a[0], (a[1] + b[1]) / 2], c2 = [b[0], (a[1] + b[1]) / 2];
          const d = `M ${a[0]} ${a[1]} C ${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${b[0]} ${b[1]}`;
          const pulse = ((f - join) / 40 + i * 0.2) % 1;
          const pt = bez(pulse, a, c1, c2, b);
          return <g key={t.t}>
            <path d={d} fill="none" stroke={P[t.hue].face} strokeWidth={3} strokeDasharray="1400" strokeDashoffset={1400 * (1 - lines)} opacity={0.9} />
            {f > join + 20 && <circle cx={pt[0]} cy={pt[1]} r={9} fill={P[t.hue].face} style={{ filter: `drop-shadow(0 0 10px ${P[t.hue].face})` }} />}
          </g>;
        })}
      </svg>
      <Tile hue="paper" at={2} from="zoom" glow style={{ left: card.x, top: card.y, width: card.w, height: card.h, padding: "34px 44px" }}>
        <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 20, letterSpacing: ".22em", color: P.paper.sub }}>THE PASSAGE IN FRONT OF YOU · JOHN 1:1</div>
        <div style={{ fontFamily: read, fontSize: 46, lineHeight: 1.35, marginTop: 18 }}>
          In the {W("beginning", "amber", once)} was the {W("Word", "violet", once + 6)}, and the {W("Word", "teal", once + 12)} was with God, and the {W("Word", "teal", once + 18)} was God.
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 18, flexWrap: "wrap" }}>
          {([["ἀρχή · archē", "amber", 0], ["λόγος · logos · G3056", "violet", 6], ["“Word” × 3 in one verse", "teal", 12], ["⇄ Genesis 1:1", "sky", 18]] as [string, Hue, number][]).map(([t, h, d]) => {
            const sp = useSpring(once + 10 + d, 12);
            return <div key={t} style={{ padding: "6px 14px", borderRadius: 999, background: P[h].face, color: P[h].ink, fontFamily: sans, fontWeight: 700, fontSize: 21, opacity: Math.min(1, sp * 1.5), transform: `translateY(${(1 - sp) * 16}px)` }}>{t}</div>;
          })}
        </div>
      </Tile>
      {TOOLS.map((t, i) => {
        const at = i === 0 ? Math.min(cue(t.k, -6), 4) : cue(t.k, -6);
        const pulse = f > join ? 1 + 0.04 * Math.sin((f - join) / 6 + i) : 1;
        return (
          <Tile key={t.t} hue={t.hue} at={at} from={t.from} glow={f > join} style={{ left: t.x, top: t.y, width: 380, padding: "20px 24px", scale: String(pulse) }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ width: 62, height: 62, borderRadius: 14, background: P[t.hue].ink, color: P[t.hue].face, display: "grid", placeItems: "center", fontFamily: serif, fontWeight: 700, fontSize: 34 }}>{t.g}</div>
              <div>
                <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 28, letterSpacing: "-0.02em" }}>{t.t}</div>
                <div style={{ fontFamily: sans, fontSize: 19, color: P[t.hue].sub, marginTop: 2 }}>{t.d}</div>
              </div>
            </div>
          </Tile>
        );
      })}
      <div style={{ position: "absolute", top: 40, left: 0, right: 0, display: "grid", justifyItems: "center" }}>
        <Eyebrow center at={join}>All working together, at once</Eyebrow>
      </div>
      <div style={{ position: "absolute", bottom: 26, left: 0, right: 0, display: "grid", justifyItems: "center", opacity: useIn(clar, 16) }}>
        <div style={{ fontFamily: serif, fontStyle: "italic", fontSize: 40, color: C.gold2 }}>With a clarity that used to take weeks.</div>
      </div>
    </Backdrop>
  );
};

/* ── app scenes ───────────────────────────────────────────────────────────────────────────────────────── */
const AppBg: React.FC<{ children: React.ReactNode }> = ({ children }) => <Backdrop glow={[50, 50]} motes={18}>{children}</Backdrop>;
const T: React.FC<{ k?: string; children: React.ReactNode; size?: number; color?: string; italic?: boolean; font?: string }> = ({ children, size = 26, color = C.cream, italic, font = sans }) =>
  <div style={{ fontFamily: font, fontSize: size, color, fontStyle: italic ? "italic" : "normal", lineHeight: 1.4 }}>{children}</div>;

const Engine: React.FC = () => {
  const cue = useCue();
  return (
    <AppBg>
      <AppFrame scale={0.78} />
      <LowerThird title="The Study Engine" sub="Ten ways into the text" at={10} out={cue("featured study")} />
      <Callout at={cue("featured study")} x={1250} y={150} w={500}>
        <T size={18} color={C.gold2}>FEATURED STUDY</T>
        <T size={40} font={serif}>2 Peter 1:1–10</T>
        <T size={22} color={C.muted}>Building a life that cannot fall</T>
      </Callout>
    </AppBg>
  );
};
const Passage: React.FC = () => {
  const cue = useCue();
  return (
    <AppBg>
      <AppFrame scale={0.78} />
      <LowerThird title="2 Peter 1:1–10" sub="King James Version" at={8} out={cue("this isn’t a list")} />
      <Callout at={cue("a life that cannot fall")} x={1240} y={760} w={560} from="up">
        <T size={44} font={serif} italic>“Building a life that cannot fall.”</T>
      </Callout>
    </AppBg>
  );
};
const Source: React.FC = () => {
  const cue = useCue();
  return (
    <AppBg>
      <AppFrame scale={0.74} />
      <LowerThird title="Faith as the knowledge of God" sub="One source runs through the passage" at={8} out={cue("Grace and peace")} />
      <Callout at={cue("Grace and peace")} x={1260} y={170} w={520}>
        <T size={18} color={C.gold2}>VERSE 2</T>
        <T size={30} font={read} italic>“Grace and peace be multiplied unto you through the knowledge of God”</T>
      </Callout>
      <Callout at={cue("all things that pertain")} x={1260} y={500} w={520}>
        <T size={18} color={C.gold2}>VERSE 3</T>
        <T size={30} font={read} italic>“all things that pertain unto life and godliness, through the knowledge of him”</T>
      </Callout>
    </AppBg>
  );
};
const Greek: React.FC = () => {
  const cue = useCue();
  const a = cue("Epignōsis"), b = cue("And gnōsis"), c = cue("relationship comes first");
  const Card: React.FC<{ at: number; y: number; gk: string; tr: string; m: string; v: string }> = ({ at, y, gk, tr, m, v }) => (
    <Callout at={at} x={1180} y={y} w={600}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
        <T size={64} font={serif}>{gk}</T><T size={28} color={C.gold2} italic font={serif}>{tr}</T>
      </div>
      <T size={30}>{m}</T>
      <T size={20} color={C.muted}>{v}</T>
    </Callout>
  );
  const arrow = useIn(c, 24);
  return (
    <AppBg>
      <AppFrame scale={0.72} />
      <LowerThird title="Under the English" sub="Two Greek words for knowledge" at={8} out={a} />
      <Card at={a} y={130} gk="ἐπίγνωσις" tr="epignōsis" m="Knowing Him" v="Verses 2, 3, 8 · relationship" />
      <Card at={b} y={520} gk="γνῶσις" tr="gnōsis" m="Knowing how to walk" v="Verse 5 · how you live it out" />
      <div style={{ position: "absolute", left: 1240, top: 448, opacity: arrow, fontFamily: sans, fontWeight: 700, fontSize: 24, color: C.gold2, transform: `translateY(${(1 - arrow) * 10}px)` }}>↓ relationship comes first</div>
    </AppBg>
  );
};

/* ── 19 · the chain, as architecture ──────────────────────────────────────────────────────────────────── */
const CHAIN: [string, string, string][] = [
  ["faith", "Faith", "pistis"], ["virtue;", "Virtue", "aretē"], ["virtue knowledge", "Knowledge", "gnōsis"], ["temperance", "Temperance", "enkrateia"],
  ["patience", "Patience", "hypomonē"], ["godliness", "Godliness", "eusebeia"], ["brotherly kindness", "Brotherly kindness", "philadelphia"], ["charity", "Charity", "agapē"],
];
const STONE = ["#e9dcc0", "#e4d2b0", "#ecd9b5", "#e0cba4", "#e8d4ad", "#e3cfa8", "#ead8b8", "#fff"];
const Chain: React.FC = () => {
  const cue = useCue(); const f = useCurrentFrame();
  const arch = cue("architecture"), miss = cue("when one is missing");
  const gone = interpolate(f, [miss, miss + 12, miss + 70, miss + 84], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const blue = useIn(arch, 30);
  return (
    <Backdrop glow={[60, 70]}>
      <AbsoluteFill style={{ padding: "0 0 0 150px", justifyContent: "center" }}>
        <div style={{ width: 720, display: "grid", gap: 26 }}>
          <Eyebrow at={4}>2 Peter 1:5–7</Eyebrow>
          <Words at={10} step={4} size={80} text="Not a list. *Architecture.*" />
          <Line at={10} size={28} font={read} color="#d6cfc2" maxW={640}>“Add to your faith virtue; and to virtue knowledge; and to knowledge temperance; and to temperance patience; and to patience godliness; and to godliness brotherly kindness; and to brotherly kindness charity.”</Line>
          <Line at={miss} size={26} color={C.gold2} maxW={640}>Each one builds on the one before it. Take one away, and what stands on it is weakened.</Line>
        </div>
      </AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: blue * 0.6 }}>
        <DrawLine x1={1080} y1={980} x2={1080} y2={130} at={arch} len={40} dash />
        <DrawLine x1={1760} y1={980} x2={1760} y2={130} at={arch} len={40} dash />
        <DrawLine x1={1040} y1={990} x2={1800} y2={990} at={arch} len={40} />
      </svg>
      {CHAIN.map(([k, name, gk], i) => {
        const at = i === 0 ? cue("Add to your faith") : cue(k, -4);
        const s = useSpring(at, 15);
        const w = 640 - i * 34, h = 92, x = 1420 - w / 2, y = 890 - i * 100;
        const cap = i === CHAIN.length - 1, isGone = i === 4 ? gone : 0;
        return (
          <div key={name} style={{ position: "absolute", left: x, top: y - (1 - s) * 160, width: w, height: h, opacity: Math.min(1, s * 1.4) * (1 - isGone * 0.85), borderRadius: 10,
            background: cap ? `linear-gradient(135deg, #ffd98a, ${C.gold})` : `linear-gradient(135deg, ${STONE[i]}, ${STONE[i]}d0)`, border: `2px solid ${cap ? "#fff3cf" : "#b89a6a"}`,
            boxShadow: cap ? `0 0 60px -10px ${C.gold}` : "0 18px 40px -20px rgba(0,0,0,.9)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 30px",
            transform: `translateX(${isGone * 40}px) rotate(${isGone * 3}deg)` }}>
            <span style={{ fontFamily: serif, fontSize: 40, color: C.ink, fontWeight: 700 }}>{name}</span>
            <span style={{ fontFamily: serif, fontStyle: "italic", fontSize: 28, color: cap ? C.navy : "#6b4a1c", fontWeight: 600 }}>{gk}</span>
          </div>
        );
      })}
    </Backdrop>
  );
};

const WordsScene: React.FC = () => {
  const cue = useCue();
  const W: [string, string, string, string][] = [["virtue, aretē", "aretē", "Virtue", "Moral courage"], ["Temperance, self", "enkrateia", "Temperance", "Self-mastery"], ["Patience, hypomonē", "hypomonē", "Patience", "Endurance under pressure"], ["charity, agapē", "agapē", "Charity", "The summit of it all"]];
  return (
    <AppBg>
      <AppFrame scale={0.72} />
      <LowerThird title="Word studies" sub="Every word in the chain, opened up" at={8} out={cue("virtue, aretē")} />
      {W.map(([k, gk, en, m], i) => (
        <Callout key={gk} at={cue(k, -4)} x={1250} y={110 + i * 210} w={540}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><T size={34} font={serif}>{en}</T><T size={28} font={serif} italic color={C.gold2}>{gk}</T></div>
          <T size={24} color={C.muted}>{m}</T>
        </Callout>
      ))}
    </AppBg>
  );
};
const Promise: React.FC = () => {
  const cue = useCue(); const f = useCurrentFrame();
  const q = cue("if ye do these things");
  const dim = interpolate(f, [q, q + 20], [0, 0.86], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AppBg>
      <AppFrame scale={0.78} />
      <AbsoluteFill style={{ background: `rgba(8,11,16,${dim})` }} />
      <Pad center w={1700}>
        <Words center at={q} step={5} size={84} font={serif} text="*“If ye do these things, ye shall never fall.”*" />
        <div style={{ marginTop: 30, marginBottom: 26 }}><Line center at={q + 40} size={26} color={C.gold2}>2 PETER 1:10</Line></div>
        <Line center at={cue("structural stability")} size={34} color={C.cream} maxW={1000}>Not a feeling of security. Structural stability: a life built in the right order, on the right foundation.</Line>
      </Pad>
    </AppBg>
  );
};

/* ── 22 · the arcs ────────────────────────────────────────────────────────────────────────────────────── */
const REFS: [string, string, string, Hue][] = [
  ["Galatians five", "Galatians 5:22–23", "The fruit of the Spirit", "green"],
  ["James one", "James 1:2–4", "Patience perfected through trials", "sky"],
  ["Romans five", "Romans 5:3–5", "Another chain: patience, experience, hope", "coral"],
  ["John seventeen", "John 17:3", "“This is life eternal, that they might know thee”", "violet"],
];
const Arcs: React.FC = () => {
  const cue = useCue(); const f = useCurrentFrame();
  const ox = 700, oy = 540;
  return (
    <Backdrop glow={[30, 50]}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {REFS.map(([k, , , h], i) => {
          const at = cue(k, -8); const p = useIn(at, 30);
          const tx = 1160, ty = 190 + i * 230;
          const p0 = [ox, oy], c1 = [ox + 220, oy], c2 = [tx - 240, ty], p3 = [tx, ty];
          const d = `M ${p0[0]} ${p0[1]} C ${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${p3[0]} ${p3[1]}`;
          const t = ((f - at) / 34) % 1; const pt = bez(t, p0, c1, c2, p3);
          return <g key={k}>
            <path d={d} fill="none" stroke={P[h].face} strokeWidth={4} strokeDasharray="1400" strokeDashoffset={1400 * (1 - p)} style={{ filter: `drop-shadow(0 0 8px ${P[h].face})` }} />
            {f > at + 24 && <circle cx={pt[0]} cy={pt[1]} r={10} fill="#fff" style={{ filter: `drop-shadow(0 0 12px ${P[h].face})` }} />}
          </g>;
        })}
      </svg>
      <Tile hue="amber" at={0} from="left" glow style={{ left: ox - 520, top: oy - 110, width: 520, padding: "34px 36px", textAlign: "center" }}>
        <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 19, letterSpacing: ".22em", color: P.amber.sub }}>THE PASSAGE</div>
        <div style={{ fontFamily: serif, fontWeight: 700, fontSize: 70, lineHeight: 1 }}>2 Peter 1</div>
        <div style={{ fontFamily: sans, fontWeight: 600, fontSize: 23, marginTop: 8, color: P.amber.sub }}>…and the rest of Scripture speaks</div>
      </Tile>
      {REFS.map(([k, ref, d, h], i) => (
        <Tile key={ref} hue={h} at={cue(k, -8) + 14} from="right" style={{ left: 1160, top: 190 + i * 230 - 72, width: 660, padding: "22px 28px" }}>
          <div style={{ fontFamily: serif, fontWeight: 700, fontSize: 46, lineHeight: 1.05 }}>{ref}</div>
          <div style={{ fontFamily: i === 3 ? read : sans, fontStyle: i === 3 ? "italic" : "normal", fontWeight: i === 3 ? 500 : 600, fontSize: 25, color: P[h].sub, marginTop: 4 }}>{d}</div>
        </Tile>
      ))}
    </Backdrop>
  );
};

/* ── 23 · weeks ───────────────────────────────────────────────────────────────────────────────────────── */
const LEATHER = ["#8e2f2a", "#2f6a45", "#2d5590", "#8a5a1f", "#5e3480"];
const Weeks: React.FC = () => {
  const cue = useCue(); const f = useCurrentFrame();
  const books = ["Lexicon", "Concordance", "Commentaries", "Cross-references", "Bible dictionary"];
  const merge = cue("And it all comes back");
  const m = interpolate(f, [merge, merge + 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  return (
    <Backdrop glow={[50, 60]}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ display: "flex", gap: 18 * (1 - m), alignItems: "flex-end", height: 520 }}>
          {books.map((b, i) => {
            const p = useIn(cue(b === "Bible dictionary" ? "cross-references" : b.toLowerCase().split(" ")[0], -6) , 18);
            return <div key={b} style={{ width: 120 * (1 - m * 0.75), height: 380 + (i % 3) * 50, borderRadius: 8, opacity: p * (1 - m * 0.6), transform: `translateY(${(1 - p) * 60}px)`,
              background: `linear-gradient(90deg, ${LEATHER[i]}, ${LEATHER[i]}cc 40%, ${LEATHER[i]})`, border: "2px solid rgba(240,210,150,.55)", boxShadow: "0 30px 60px -24px rgba(0,0,0,.9)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", fontFamily: serif, fontSize: 34, color: C.gold2, opacity: 1 - m }}>{b}</span>
            </div>;
          })}
        </div>
        <div style={{ position: "absolute", top: 150, fontFamily: sans, fontWeight: 700, fontSize: 26, letterSpacing: "0.3em", color: C.muted, opacity: useInOut(cue("weeks"), merge + 10, 16) }}>WEEKS OF STUDY</div>
        <div style={{ position: "absolute", width: 900 * m, height: 2, background: C.gold2, boxShadow: `0 0 30px ${C.gold}`, top: 560 }} />
        <div style={{ position: "absolute", opacity: interpolate(f, [cue("the lexicon", -14), cue("the lexicon", 0)], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <Words center at={4} step={5} size={84} text="What would that take / *with a shelf of books?*" />
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 170 }}>
        <Words center at={merge + 10} size={80} text="And it all comes back / *to the text.*" />
      </AbsoluteFill>
    </Backdrop>
  );
};

/* ── 24 · the rest of the desk ────────────────────────────────────────────────────────────────────────── */
const Desk: React.FC = () => {
  const cue = useCue(); const f = useCurrentFrame(); const { durationInFrames } = useVideoConfig();
  const mb = cue("the Message Builder"), wv = cue("And Walk in Victory");
  const v = interpolate(f, [wv - 6, wv + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AppBg>
      <AppFrame scale={0.78} skip={1.2} />{/* the Reader is still loading for the first second of its clip */}
      <LowerThird title="The Bible Reader" sub="Hebrew and Greek under the English" at={10} out={mb - 6} />
      <LowerThird title="The Message Builder" sub="Your burden, built into a message, in your own voice" at={mb} out={wv - 4} />
      <AbsoluteFill style={{ opacity: v }}><Photo src="victory-soldier.jpg" side="left" dark={0.75} from={1.1} to={1.18} /></AbsoluteFill>
      {v > 0 && <LowerThird title="Walk in Victory" sub="Your own walk with God, every day" at={wv + 6} out={durationInFrames - 4} />}
    </AppBg>
  );
};

/* ── 25–26 · the engineering ──────────────────────────────────────────────────────────────────────────── */
const Built: React.FC = () => {
  const cue = useCue(); const f = useCurrentFrame();
  const h = cue("hundreds of hours");
  const ring = interpolate(f, [h, h + 70], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  return (
    <Backdrop glow={[70, 50]}>
      <AbsoluteFill style={{ opacity: interpolate(f, [cue("The team", -14), cue("The team", 0)], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
        <Pad y={40}><Words at={cue("this is where the fear", -4)} step={5} size={84} text="This is where / *the fear usually lives.*" /></Pad>
      </AbsoluteFill>
      <Pad y={-20}>
        <Eyebrow at={4}>How it’s built</Eyebrow>
        <Words at={cue("hundreds of hours")} step={5} size={92} text="Hundreds of hours / *of engineering.*" />
        <Line at={cue("one specific thing")} size={36} color={C.cream}>One purpose: stay faithful to Scripture.</Line>
      </Pad>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: 60 }, (_, i) => {
          const a = (i / 60) * Math.PI * 2 - Math.PI / 2; const on = i / 60 < ring;
          const r1 = 250, r2 = i % 5 === 0 ? 210 : 228, cx = 1450, cy = 540;
          return <line key={i} x1={cx + Math.cos(a) * r1} y1={cy + Math.sin(a) * r1} x2={cx + Math.cos(a) * r2} y2={cy + Math.sin(a) * r2} stroke={on ? C.gold2 : "#334058"} strokeWidth={i % 5 === 0 ? 4 : 2} strokeLinecap="round" />;
        })}
        <circle cx={1450} cy={540} r={160} fill="none" stroke={C.line} strokeWidth={1} />
      </svg>
      <div style={{ position: "absolute", left: 1450 - 150, top: 540 - 40, width: 300, textAlign: "center", fontFamily: serif, fontSize: 54, color: C.gold2, opacity: useIn(cue("stay faithful"), 20) }}>Faithful</div>
    </Backdrop>
  );
};
const Flow: React.FC = () => {
  const cue = useCue(); const f = useCurrentFrame();
  const hand = cue("it’s handed"), chk = cue("are checked"), drift = cue("built not to drift"), fw = cue("fixed doctrinal framework");
  const Node: React.FC<{ at: number; x: number; y: number; w?: number; t: string; d?: string; hue: Hue; from?: "left" | "right" | "up" | "down" | "zoom" }> = ({ at, x, y, w = 300, t, d, hue, from = "zoom" }) => (
    <Tile hue={hue} at={at} from={from} glow={hue === "amber"} style={{ left: x, top: y, width: w, padding: "18px 20px", textAlign: "center" }}>
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 27, letterSpacing: "-0.01em" }}>{t}</div>
      {d && <div style={{ fontFamily: sans, fontWeight: 600, fontSize: 19, color: P[hue].sub, marginTop: 4 }}>{d}</div>}
    </Tile>
  );
  const rails = useIn(drift, 30);
  return (
    <Backdrop glow={[50, 50]} motes={16}>
      <div style={{ position: "absolute", top: 90, left: 0, right: 0, textAlign: "center" }}><Eyebrow center at={4}>Before it writes a single word</Eyebrow></div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <DrawLine x1={330} y1={540} x2={520} y2={540} at={hand} color={P.paper.face} w={4} />
        {[400, 540, 680].map((y, i) => <DrawLine key={y} x1={820} y1={y} x2={950} y2={540} at={hand + 20 + i * 8} color={[P.coral.face, P.violet.face, P.sky.face][i]} w={4} />)}
        <DrawLine x1={1230} y1={540} x2={1330} y2={540} at={chk - 10} color={P.amber.face} w={4} />
        <DrawLine x1={1630} y1={540} x2={1700} y2={540} at={chk + 20} color={P.teal.face} w={4} />
        {/* pulses carrying the material along */}
        {([[330, 540, 520, 540, hand + 20, P.paper.face], [820, 400, 950, 540, hand + 40, P.coral.face], [820, 540, 950, 540, hand + 44, P.violet.face], [820, 680, 950, 540, hand + 48, P.sky.face], [1230, 540, 1330, 540, chk + 10, P.amber.face], [1630, 540, 1700, 540, chk + 36, P.teal.face]] as [number, number, number, number, number, string][]).map(([x1, y1, x2, y2, at, c], i) => {
          if (f < at) return null; const t = ((f - at) / 26) % 1;
          return <circle key={i} cx={x1 + (x2 - x1) * t} cy={y1 + (y2 - y1) * t} r={8} fill="#fff" style={{ filter: `drop-shadow(0 0 10px ${c})` }} />;
        })}
        <line x1={120} y1={250} x2={1800} y2={250} stroke={C.gold} strokeWidth={3} opacity={rails} strokeDasharray="1680" strokeDashoffset={1680 * (1 - rails)} />
        <line x1={120} y1={830} x2={1800} y2={830} stroke={C.gold} strokeWidth={3} opacity={rails} strokeDasharray="1680" strokeDashoffset={1680 * (1 - rails)} />
      </svg>
      <Node at={6} x={80} y={490} w={250} t="Your passage" hue="paper" from="left" />
      <Node at={hand + 10} x={520} y={340} t="The King James text" hue="coral" from="up" />
      <Node at={cue("the original Hebrew", -4)} x={520} y={482} t="Hebrew & Greek" d="Strong’s and the lexicon" hue="violet" from="left" />
      <Node at={cue("cross-references most", -4)} x={520} y={630} t="Cross-references" d="the most linked" hue="sky" from="down" />
      <Node at={hand + 30} x={950} y={466} w={280} t="The Study Engine" d="writes your study" hue="amber" />
      <Node at={chk} x={1330} y={476} t="Quote check" d="against the King James" hue="teal" from="right" />
      <Node at={chk + 26} x={1700} y={486} w={170} t="You" hue="paper" from="right" />
      <div style={{ position: "absolute", top: 205, left: 0, right: 0, textAlign: "center", fontFamily: sans, fontWeight: 600, fontSize: 24, letterSpacing: "0.2em", color: C.gold2, opacity: rails }}>BUILT NOT TO DRIFT</div>
      <div style={{ position: "absolute", top: 845, left: 0, right: 0, textAlign: "center", fontFamily: sans, fontWeight: 600, fontSize: 24, letterSpacing: "0.2em", color: C.gold2, opacity: useIn(cue("not to bring opinions"), 20) }}>NO OPINIONS OF ITS OWN</div>
      <div style={{ position: "absolute", bottom: 90, left: 0, right: 0, textAlign: "center" }}><Line center at={fw} size={34} color={C.cream} maxW={1500}>A fixed doctrinal framework. Always anchored in Scripture.</Line></div>
    </Backdrop>
  );
};

/* ── 27–28 · what it can't do, and what it can ────────────────────────────────────────────────────────── */
const Cannot: React.FC = () => {
  const cue = useCue();
  const L4: [string, string][] = [["It can’t pray", "It can’t pray."], ["It can’t seek", "It can’t seek the face of God."], ["It can’t receive", "It can’t receive inspiration."], ["it can’t tell you", "It can’t tell you what God is saying to you."]];
  return (
    <Backdrop glow={[50, 40]}>
      <Pad center>
        <Eyebrow center at={4}>What it will never do</Eyebrow>
        <div style={{ display: "grid", gap: 14 }}>
          {L4.map(([k, t]) => <Words key={t} center at={cue(k, -4)} step={3} size={64} text={t} />)}
        </div>
        <Words center at={cue("Those belong to you")} step={5} size={58} text="*Those belong to you, and to your time in His presence.*" />
      </Pad>
      <Vignette />
    </Backdrop>
  );
};
const Better: React.FC = () => {
  const cue = useCue();
  const three: [string, string][] = [["greater depth", "Depth"], ["greater clarity", "Clarity"], ["greater impact", "Impact"]];
  return (
    <Backdrop glow={[50, 55]}>
      <Pad center>
        <Words center at={6} step={4} size={64} text="It shows you what’s *already in the text.*" />
        <div style={{ display: "flex", gap: 60, justifyContent: "center", margin: "20px 0" }}>
          {three.map(([k, w], i) => { const s = useSpring(cue(k, -4), 13); return <div key={w} style={{ fontFamily: serif, fontWeight: 600, fontSize: 104, color: [P.teal.face, P.sky.face, P.amber.face][i], textShadow: `0 0 40px ${[P.teal.face, P.sky.face, P.amber.face][i]}66`, opacity: Math.min(1, s * 1.4), transform: `scale(${0.7 + 0.3 * s})` }}>{w}</div>; })}
        </div>
        <Words center at={cue("It won’t replace you")} step={4} size={70} text="It won’t replace you. / *It makes you better.*" />
      </Pad>
    </Backdrop>
  );
};

/* ── 29 · rapid fire (2026-12-17: questions now; a colour wash and a punch on every beat) ──────────────── */
const Rapid: React.FC = () => {
  const cue = useCue(); const f = useCurrentFrame(); const { durationInFrames } = useVideoConfig();
  const beats: [string, string, Hue][] = [["Do you want change", "Change?", "teal"], ["come prepared", "Come prepared.", "amber"], ["a depth you’ve never", "A depth you’ve never brought before.", "violet"],
    ["carried for years", "Questions you’ve carried for years?", "sky"], ["ready for answers", "Answers.", "coral"], ["study richer", "Richer study.", "green"], ["teaching stronger", "Stronger teaching.", "amber"], ["walk with God clearer", "A clearer walk with God.", "teal"]];
  const at = beats.map(([k]) => cue(k, -3));
  return (
    <Backdrop glow={[50, 50]} motes={50}>
      {beats.map(([, t, h], i) => {
        const end = i + 1 < beats.length ? at[i + 1] : durationInFrames;
        const p = interpolate(f, [at[i], at[i] + 7, end - 4, end + 3], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const pop = useSpring(at[i], 11);
        const z = interpolate(f, [at[i], end], [0.98, 1.05], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const side = i % 2 ? -1 : 1;
        return <AbsoluteFill key={t} style={{ opacity: p }}>
          <AbsoluteFill style={{ background: `radial-gradient(ellipse at ${50 + side * 18}% 50%, ${P[h].face}88 0%, ${P[h].face}2a 42%, transparent 72%)` }} />
          <div style={{ position: "absolute", top: 0, bottom: 0, left: `${side > 0 ? -10 : 70}%`, width: "40%", transform: `skewX(-16deg) translateX(${(1 - pop) * side * -300}px)`, background: `linear-gradient(90deg, transparent, ${P[h].face}22, transparent)` }} />
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
            <div style={{ fontFamily: i % 2 ? serif : sans, fontStyle: i % 2 ? "italic" : "normal", fontWeight: i % 2 ? 600 : 800, fontSize: t.length > 20 ? 100 : 156, letterSpacing: i % 2 ? 0 : "-0.04em",
              color: i % 2 ? P[h].face : C.cream, textShadow: `0 0 60px ${P[h].face}55`, transform: `scale(${z * (0.85 + 0.15 * pop)}) translateX(${(1 - pop) * side * 120}px)`, textAlign: "center", maxWidth: 1600 }}>{t}</div>
          </AbsoluteFill>
        </AbsoluteFill>;
      })}
    </Backdrop>
  );
};

/* ── 30 · we welcome you ──────────────────────────────────────────────────────────────────────────────────── */
const Present: React.FC = () => {
  const cue = useCue(); const f = useCurrentFrame();
  const mark = cue("MinistryOS", -2);
  const s = useSpring(mark, 22);
  const sweep = interpolate(f, [mark + 10, mark + 60], [-30, 130], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <Backdrop glow={[50, 50]} motes={60}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "absolute", width: 1100, height: 1100, borderRadius: "50%", background: `radial-gradient(circle, ${C.gold}40 0%, transparent 60%)`, opacity: s, transform: `scale(${0.7 + 0.3 * s})` }} />
        <div style={{ position: "absolute", top: 0, bottom: 0, display: "grid", placeItems: "center", opacity: interpolate(f, [mark - 10, mark], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <Words center at={cue("Well,")} step={5} size={84} text="With great care, / *and with great joy.*" />
        </div>
        <div style={{ position: "absolute", top: 230, opacity: interpolate(f, [mark - 4, mark + 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}><Words center at={mark - 4} step={4} size={64} text="We welcome you *to*" /></div>
        <div style={{ position: "relative", fontFamily: sans, fontWeight: 600, fontSize: 200, letterSpacing: "-0.05em", color: C.cream, opacity: Math.min(1, s * 1.3), transform: `scale(${0.88 + 0.12 * s})`, filter: `blur(${(1 - Math.min(1, s)) * 10}px)` }}>
          Ministry<b style={{ fontWeight: 800, color: C.gold2 }}>OS</b>
          {/* the light sweep, clipped to the letters */}
          <div aria-hidden style={{ position: "absolute", inset: 0, color: "transparent", WebkitBackgroundClip: "text", backgroundClip: "text",
            backgroundImage: `linear-gradient(100deg, transparent ${sweep - 10}%, rgba(255,246,225,.75) ${sweep}%, transparent ${sweep + 10}%)` }}>Ministry<b style={{ fontWeight: 800 }}>OS</b></div>
        </div>
        <div style={{ position: "absolute", top: 700 }}><Line center at={mark + 40} size={34} color={C.muted}>Read it. Understand it. Live it.</Line></div>
        <div style={{ position: "absolute", top: 780 }}><Line center at={mark + 70} size={26} color={C.gold2}>getministryos.com</Line></div>
      </AbsoluteFill>
    </Backdrop>
  );
};

export const SCENES: Record<string, React.FC> = {
  open: Open, questions: Questions, surface: Surface, notfirst: NotFirst,
  ...Object.fromEntries(ERAS.map((e, i) => [e.id, () => <Era i={i} />])),
  point: Point, today: Today, allinone: AllInOne,
  engine: Engine, passage: Passage, source: Source, greek: Greek, chain: Chain, words: WordsScene, promise: Promise,
  arcs: Arcs, weeks: Weeks, desk: Desk, built: Built, flow: Flow, cannot: Cannot, better: Better, rapid: Rapid, present: Present,
};

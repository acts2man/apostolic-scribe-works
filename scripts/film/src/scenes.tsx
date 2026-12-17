// The scenes of "What is MinistryOS", one per narration line (scripts/tutorials/film.cjs). Each times its motion
// to the words with useCue(phrase). Facts and quotations: see the header of film.cjs.
import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, read, sans, serif } from "./theme";
import { AppFrame, Backdrop, Callout, DrawLine, Eyebrow, Line, LowerThird, Photo, Vignette, Words, ease, useCue, useIn, useInOut, useSpring } from "./kit";

const Pad: React.FC<{ children: React.ReactNode; x?: number; y?: number; center?: boolean; w?: number }> = ({ children, x = 150, y = 0, center, w = 1100 }) => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: center ? "center" : "flex-start", padding: center ? 0 : `0 0 0 ${x}px`, transform: `translateY(${y}px)` }}>
    <div style={{ display: "grid", gap: 30, maxWidth: w, textAlign: center ? "center" : "left", justifyItems: center ? "center" : "start" }}>{children}</div>
  </AbsoluteFill>
);

/* ── 1 · welcome ──────────────────────────────────────────────────────────────────────────────────────── */
const Open: React.FC = () => {
  const cue = useCue();
  return (
    <AbsoluteFill>
      <Photo src="open-word.jpg" side="left" dark={0.92} from={1.08} to={1.2} />
      <Vignette />
      <Pad>
        <Eyebrow at={6}>MinistryOS</Eyebrow>
        <Words at={14} step={5} size={104} text="Every generation reached / for a tool *to open the Word.*" />
        <Line at={cue("A lot of believers")} size={30} maxW={760}>An honest conversation about artificial intelligence, and the Word of God.</Line>
      </Pad>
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

/* ── 3 · the surface ──────────────────────────────────────────────────────────────────────────────────── */
const Surface: React.FC = () => {
  const cue = useCue(); const f = useCurrentFrame(); const { durationInFrames } = useVideoConfig();
  const sink = interpolate(f, [cue("Very few"), cue("Very few") + 90], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  const two = cue("two things");
  const layers = ["The text", "The original words", "The context", "The whole counsel of Scripture"];
  return (
    <Backdrop glow={[50, 20]} motes={20}>
      <AbsoluteFill style={{ transform: `translateY(${-sink * 170}px)` }}>
        <div style={{ position: "absolute", top: 390, left: 0, right: 0, height: 2, background: `linear-gradient(90deg, transparent, ${C.gold2}, transparent)`, opacity: useIn(6, 30) }} />
        <div style={{ position: "absolute", top: 250, left: 0, right: 0, textAlign: "center" }}>
          <Eyebrow center at={cue("at the surface")}>The surface</Eyebrow>
          <div style={{ marginTop: 24 }}><Line center at={cue("a quick question")} size={34} color={C.cream}>A quick question. A quick answer.</Line></div>
        </div>
        {layers.map((l, i) => {
          const p = useIn(cue("engineered") + i * 10, 24);
          return <div key={l} style={{ position: "absolute", top: 470 + i * 120, left: 360 + i * 40, right: 360 + i * 40, height: 92, borderRadius: 18, opacity: p * (0.9 - i * 0.12),
            background: `linear-gradient(90deg, rgba(36,49,73,${0.6 + i * 0.08}), rgba(20,28,42,${0.8 + i * 0.04}))`, border: `1px solid ${C.line}`, display: "grid", placeItems: "center",
            fontFamily: serif, fontSize: 38, color: C.cream, transform: `translateY(${(1 - p) * 30}px)` }}>{l}</div>;
        })}
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 110, gap: 18 }}>
        <div style={{ display: "flex", gap: 26 }}>
          {["Nothing here to fear", "Your study, your ministry, your walk with God"].map((t, i) => {
            const p = useInOut(two + 8 + i * 26, durationInFrames, 18);
            return <div key={t} style={{ opacity: p, transform: `translateY(${(1 - p) * 20}px)`, padding: "18px 30px", borderRadius: 999, border: `1px solid ${C.gold}`, background: "rgba(12,17,26,.85)", fontFamily: sans, fontWeight: 600, fontSize: 28, color: C.cream }}>{t}</div>;
          })}
        </div>
      </AbsoluteFill>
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
const NotFirst: React.FC = () => {
  const cue = useCue();
  return (
    <Backdrop glow={[30, 45]}>
      <Pad y={-60}>
        <Eyebrow at={4}>The long road</Eyebrow>
        <Words at={12} step={5} size={96} text="This isn’t the first tool. / *It’s the next one.*" />
        <Line at={cue("Every serious student")} size={32} maxW={820}>Every serious student of Scripture, in every generation, has reached for one.</Line>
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
            return <div key={i} style={{ opacity: p, transform: `translateY(${(1 - p) * 20}px)`, padding: "26px 28px", borderRadius: 18, border: `1px solid ${i ? C.gold : "rgba(255,255,255,.14)"}`, background: i ? "rgba(201,149,43,.12)" : "rgba(12,17,26,.6)" }}>
              <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 28, color: i ? C.gold2 : C.cream }}>{t as string}</div>
              <div style={{ fontFamily: sans, fontSize: 24, color: "#d6cfc2", marginTop: 8, lineHeight: 1.45 }}>{d as string}</div>
            </div>;
          })}
        </div>
      </Pad>
      <RoadStrip active={7} at={0} />
    </AbsoluteFill>
  );
};

/* ── 14 · all in one ──────────────────────────────────────────────────────────────────────────────────── */
const TOOLS: [string, string, string][] = [
  ["dictionary", "The dictionary", "What a word means"],
  ["concordance", "The concordance", "Where else it is written"],
  ["study Bible", "The study Bible", "Notes in the margin"],
  ["Greek and the Hebrew", "Greek & Hebrew", "The word before it was English"],
  ["cross-references", "The cross-references", "Scripture speaking to Scripture"],
];
const AllInOne: React.FC = () => {
  const cue = useCue(); const f = useCurrentFrame();
  const join = cue("all working together");
  const conv = interpolate(f, [join, join + 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  const core = useSpring(join + 20, 14);
  return (
    <Backdrop glow={[50, 50]}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        {TOOLS.map(([k, t, d], i) => {
          const at = cue(k, -6); const p = useIn(at, 18);
          const ang = (i / TOOLS.length) * Math.PI * 2 - Math.PI / 2 + f / 600;
          const R = 380 * (1 - conv * 0.78);
          return <div key={t} style={{ position: "absolute", left: 960 + Math.cos(ang) * R * 1.45 - 170, top: 540 + Math.sin(ang) * R - 56, width: 340, opacity: p * (1 - conv * 0.85),
            transform: `scale(${(0.9 + 0.1 * p) * (1 - conv * 0.4)})`, padding: "18px 22px", borderRadius: 18, border: `1px solid ${C.line}`, background: "rgba(14,20,30,.92)", textAlign: "center" }}>
            <div style={{ fontFamily: serif, fontSize: 36, color: C.cream }}>{t}</div>
            <div style={{ fontFamily: sans, fontSize: 19, color: C.muted, marginTop: 2 }}>{d}</div>
          </div>;
        })}
        <div style={{ position: "absolute", width: 520, height: 520, borderRadius: "50%", background: `radial-gradient(circle, ${C.gold}55 0%, transparent 65%)`, opacity: core, transform: `scale(${0.6 + 0.4 * core})` }} />
        <div style={{ position: "absolute", fontFamily: sans, fontWeight: 600, fontSize: 96, letterSpacing: "-0.045em", color: C.cream, opacity: core, transform: `scale(${0.85 + 0.15 * core})` }}>Ministry<b style={{ fontWeight: 800, color: C.gold2 }}>OS</b></div>
        <div style={{ position: "absolute", top: 640, fontFamily: sans, fontSize: 28, color: C.muted, opacity: useIn(cue("with a clarity"), 20) }}>All of it, working together, on the passage in front of you.</div>
      </AbsoluteFill>
      <Vignette />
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
            background: cap ? `linear-gradient(135deg, ${C.gold2}, ${C.gold})` : `linear-gradient(135deg, #2c3a52, #1c2638)`, border: `1px solid ${cap ? C.gold2 : C.line}`,
            boxShadow: cap ? `0 0 60px -10px ${C.gold}` : "0 18px 40px -20px rgba(0,0,0,.9)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 30px",
            transform: `translateX(${isGone * 40}px) rotate(${isGone * 3}deg)` }}>
            <span style={{ fontFamily: serif, fontSize: 40, color: cap ? C.ink : C.cream, fontWeight: 600 }}>{name}</span>
            <span style={{ fontFamily: serif, fontStyle: "italic", fontSize: 28, color: cap ? C.navy : C.gold2 }}>{gk}</span>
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
const REFS: [string, string, string][] = [
  ["Galatians five", "Galatians 5:22–23", "The fruit of the Spirit"],
  ["James one", "James 1:2–4", "Patience perfected through trials"],
  ["Romans five", "Romans 5:3–5", "Another chain: patience, experience, hope"],
  ["John seventeen", "John 17:3", "“This is life eternal, that they might know thee”"],
];
const Arcs: React.FC = () => {
  const cue = useCue();
  const ox = 520, oy = 540;
  return (
    <Backdrop glow={[30, 50]}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {REFS.map(([k], i) => {
          const at = cue(k, -8); const p = useIn(at, 34);
          const tx = 1180, ty = 210 + i * 220;
          const path = `M ${ox} ${oy} C ${ox + 260} ${oy - 40}, ${tx - 300} ${ty}, ${tx - 20} ${ty}`;
          return <path key={k} d={path} fill="none" stroke={C.gold2} strokeWidth={2.5} strokeDasharray="1400" strokeDashoffset={1400 * (1 - p)} opacity={0.85} style={{ filter: `drop-shadow(0 0 6px ${C.gold})` }} />;
        })}
      </svg>
      <div style={{ position: "absolute", left: ox - 210, top: oy - 90, width: 420, textAlign: "center", padding: "30px 0", borderRadius: 24, border: `1px solid ${C.gold}`, background: "rgba(14,20,30,.95)", boxShadow: `0 0 80px -20px ${C.gold}`, opacity: useIn(0, 16) }}>
        <div style={{ fontFamily: serif, fontSize: 56, color: C.cream }}>2 Peter 1</div>
        <div style={{ fontFamily: sans, fontSize: 22, color: C.gold2, marginTop: 4 }}>The rest of Scripture speaks</div>
      </div>
      {REFS.map(([k, ref, d], i) => {
        const at = cue(k, -8); const p = useIn(at + 18, 20);
        return <div key={ref} style={{ position: "absolute", left: 1180, top: 210 + i * 220 - 55, width: 600, opacity: p, transform: `translateX(${(1 - p) * 30}px)`, padding: "20px 26px", borderRadius: 18, border: `1px solid ${C.line}`, background: "rgba(14,20,30,.92)" }}>
          <div style={{ fontFamily: serif, fontSize: 40, color: C.cream }}>{ref}</div>
          <div style={{ fontFamily: i === 3 ? read : sans, fontStyle: i === 3 ? "italic" : "normal", fontSize: 24, color: C.muted, marginTop: 2 }}>{d}</div>
        </div>;
      })}
    </Backdrop>
  );
};

/* ── 23 · weeks ───────────────────────────────────────────────────────────────────────────────────────── */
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
              background: `linear-gradient(90deg, #3a2a1c, #5a412a 40%, #3a2a1c)`, border: "1px solid rgba(217,180,106,.35)", display: "flex", alignItems: "center", justifyContent: "center" }}>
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
  const cue = useCue();
  const hand = cue("it’s handed"), chk = cue("are checked"), drift = cue("built not to drift"), fw = cue("fixed doctrinal framework");
  const Node: React.FC<{ at: number; x: number; y: number; w?: number; t: string; d?: string; gold?: boolean }> = ({ at, x, y, w = 300, t, d, gold }) => {
    const s = useSpring(at, 16);
    return <div style={{ position: "absolute", left: x, top: y, width: w, opacity: Math.min(1, s * 1.3), transform: `scale(${0.9 + 0.1 * s})`, padding: "18px 20px", borderRadius: 18, textAlign: "center",
      border: `1px solid ${gold ? C.gold : C.line}`, background: gold ? "rgba(201,149,43,.16)" : "rgba(14,20,30,.94)", boxShadow: gold ? `0 0 70px -20px ${C.gold}` : "none" }}>
      <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 27, color: gold ? C.gold2 : C.cream }}>{t}</div>
      {d && <div style={{ fontFamily: sans, fontSize: 19, color: C.muted, marginTop: 4 }}>{d}</div>}
    </div>;
  };
  const rails = useIn(drift, 30);
  return (
    <Backdrop glow={[50, 50]} motes={16}>
      <div style={{ position: "absolute", top: 90, left: 0, right: 0, textAlign: "center" }}><Eyebrow center at={4}>Before it writes a single word</Eyebrow></div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <DrawLine x1={330} y1={540} x2={520} y2={540} at={hand} />
        {[400, 540, 680].map((y, i) => <DrawLine key={y} x1={820} y1={y} x2={950} y2={540} at={hand + 20 + i * 8} />)}
        <DrawLine x1={1230} y1={540} x2={1330} y2={540} at={chk - 10} />
        <DrawLine x1={1630} y1={540} x2={1700} y2={540} at={chk + 20} />
        <line x1={120} y1={250} x2={1800} y2={250} stroke={C.gold} strokeWidth={3} opacity={rails} strokeDasharray="1680" strokeDashoffset={1680 * (1 - rails)} />
        <line x1={120} y1={830} x2={1800} y2={830} stroke={C.gold} strokeWidth={3} opacity={rails} strokeDasharray="1680" strokeDashoffset={1680 * (1 - rails)} />
      </svg>
      <Node at={6} x={80} y={490} w={250} t="Your passage" />
      <Node at={hand + 10} x={520} y={350} t="The King James text" />
      <Node at={cue("the original Hebrew", -4)} x={520} y={490} t="Hebrew & Greek" d="Strong’s and the lexicon" />
      <Node at={cue("cross-references most", -4)} x={520} y={630} t="Cross-references" d="the most linked" />
      <Node at={hand + 30} x={950} y={470} w={280} t="The Study Engine" d="writes your study" gold />
      <Node at={chk} x={1330} y={480} t="Quote check" d="against the King James" />
      <Node at={chk + 26} x={1700} y={490} w={170} t="You" />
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
          {three.map(([k, w]) => { const s = useSpring(cue(k, -4), 13); return <div key={w} style={{ fontFamily: serif, fontSize: 96, color: C.gold2, opacity: Math.min(1, s * 1.4), transform: `scale(${0.7 + 0.3 * s})` }}>{w}</div>; })}
        </div>
        <Words center at={cue("It won’t replace you")} step={4} size={70} text="It won’t replace you. / *It makes you better.*" />
      </Pad>
    </Backdrop>
  );
};

/* ── 29 · rapid fire ──────────────────────────────────────────────────────────────────────────────────── */
const Rapid: React.FC = () => {
  const cue = useCue(); const f = useCurrentFrame(); const { durationInFrames } = useVideoConfig();
  const beats: [string, string][] = [["if you want change", "Change."], ["come prepared", "Prepared."], ["a depth you’ve never", "A depth you’ve never brought before."], ["carried questions", "Questions you’ve carried for years."], ["ready for answers", "Answers."], ["study richer", "Richer study."], ["teaching stronger", "Stronger teaching."], ["walk with God clearer", "A clearer walk with God."]];
  const at = beats.map(([k]) => cue(k, -3));
  return (
    <Backdrop glow={[50, 50]} motes={50}>
      {beats.map(([, t], i) => {
        const end = i + 1 < beats.length ? at[i + 1] : durationInFrames;
        const p = interpolate(f, [at[i], at[i] + 8, end - 4, end + 4], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const z = interpolate(f, [at[i], end], [0.94, 1.04], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return <AbsoluteFill key={t} style={{ alignItems: "center", justifyContent: "center", opacity: p }}>
          <div style={{ fontFamily: i % 2 ? serif : sans, fontStyle: i % 2 ? "italic" : "normal", fontWeight: i % 2 ? 500 : 700, fontSize: t.length > 20 ? 96 : 150, letterSpacing: i % 2 ? 0 : "-0.04em", color: i % 2 ? C.gold2 : C.cream, transform: `scale(${z})`, textAlign: "center", maxWidth: 1500 }}>{t}</div>
        </AbsoluteFill>;
      })}
    </Backdrop>
  );
};

/* ── 30 · we present ──────────────────────────────────────────────────────────────────────────────────── */
const Present: React.FC = () => {
  const cue = useCue(); const f = useCurrentFrame();
  const mark = cue("MinistryOS", -2);
  const s = useSpring(mark, 22);
  const sweep = interpolate(f, [mark + 10, mark + 60], [-30, 130], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <Backdrop glow={[50, 50]} motes={60}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "absolute", width: 1100, height: 1100, borderRadius: "50%", background: `radial-gradient(circle, ${C.gold}40 0%, transparent 60%)`, opacity: s, transform: `scale(${0.7 + 0.3 * s})` }} />
        <div style={{ position: "absolute", top: 0, bottom: 0, display: "grid", placeItems: "center", opacity: interpolate(f, [cue("we proudly present", -16), cue("we proudly present", -2)], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <Words center at={cue("with great care", -4)} step={6} size={76} text="With great care, / *and with great joy.*" />
        </div>
        <div style={{ position: "absolute", top: 330 }}><Eyebrow center at={cue("we proudly present", -6)}>We proudly present</Eyebrow></div>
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

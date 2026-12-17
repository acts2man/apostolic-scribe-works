import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import manifest from "./manifest.json";
import { SCENES } from "./scenes";
import { Ground, SceneProvider, ease } from "./kit";
import { C, P } from "./theme";

/* Scenes slide over one continuous navy ground (owner, 2026-12-17: "things slide to the left, the screen slides to
 * the right"). Where a run of scenes is really one picture, they cut instead: the road of eras (its timeline stays
 * put) and consecutive app scenes (one continuous recording). */
const ROAD = new Set(["notfirst", "era1455", "era1611", "era1737", "era1890", "era1908", "era1980", "era2008", "point", "today"]);
type S = (typeof manifest.scenes)[number];
const linked = (a?: S, b?: S) => !!a && !!b && ((ROAD.has(a.id) && ROAD.has(b.id)) || (a.kind === "app" && b.kind === "app"));
const IN = 16, OUT = 10;

const Move: React.FC<{ dur: number; dir: number; enter: boolean; exit: boolean; children: React.ReactNode }> = ({ dur, dir, enter, exit, children }) => {
  const f = useCurrentFrame();
  const a = enter ? interpolate(f, [0, IN], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease }) : 1;
  const b = exit ? interpolate(f, [dur - OUT, dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const x = (1 - a) * dir * 260 - b * dir * 200;
  return <AbsoluteFill style={{ opacity: Math.min(a, 1 - b), transform: `translateX(${x}px) scale(${0.97 + 0.03 * a})` }}>{children}</AbsoluteFill>;
};

/** A coloured streak that sweeps across the cut, in the direction of travel. */
const Streak: React.FC<{ dir: number; hue: string }> = ({ dir, hue }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  const x = dir > 0 ? 120 - p * 160 : -40 + p * 160;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: Math.sin(p * Math.PI) * 0.55 }}>
      <div style={{ position: "absolute", top: -200, bottom: -200, left: `${x}%`, width: 220, transform: "skewX(-18deg)",
        background: `linear-gradient(90deg, transparent, ${hue}aa, ${C.gold2}cc, transparent)`, filter: "blur(18px)" }} />
    </AbsoluteFill>
  );
};
const STREAK = [P.teal.face, P.amber.face, P.sky.face, P.violet.face, P.coral.face];

export const Film: React.FC = () => {
  const f = useCurrentFrame(); const { durationInFrames } = useVideoConfig();
  const all = Math.min(interpolate(f, [0, 30], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [durationInFrames - 45, durationInFrames], [1, 0], { extrapolateLeft: "clamp" }));
  const sc = manifest.scenes;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ opacity: all }}>
        <Ground>
          {sc.map((s, i) => {
            const Scene = SCENES[s.id];
            const enter = i > 0 && !linked(sc[i - 1], s), exit = i < sc.length - 1 && !linked(s, sc[i + 1]);
            const dir = i % 3 === 2 ? -1 : 1;
            return (
              <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}>
                <SceneProvider value={{ id: s.id, say: s.say, lead: s.lead, voice: s.voice, dur: s.dur, clipFrom: (s as { clipFrom?: number }).clipFrom }}>
                  <Move dur={s.dur} dir={dir} enter={enter} exit={exit}>{Scene ? <Scene /> : null}</Move>
                </SceneProvider>
                {enter && <Streak dir={dir} hue={STREAK[i % STREAK.length]} />}
              </Sequence>
            );
          })}
        </Ground>
      </AbsoluteFill>
      {sc.map((s) => (
        <Sequence key={`a-${s.id}`} from={s.from + s.lead} durationInFrames={s.dur - s.lead}><Audio src={staticFile(s.voiceFile)} /></Sequence>
      ))}
    </AbsoluteFill>
  );
};

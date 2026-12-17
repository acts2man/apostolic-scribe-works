import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import manifest from "./manifest.json";
import { SCENES } from "./scenes";
import { SceneProvider } from "./kit";

/** A soft dissolve in and out of each scene. */
const Fade: React.FC<{ dur: number; children: React.ReactNode; first?: boolean; last?: boolean }> = ({ dur, children, first, last }) => {
  const f = useCurrentFrame();
  const o = Math.min(interpolate(f, [0, first ? 30 : 10], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [dur - (last ? 45 : 8), dur], [1, 0], { extrapolateLeft: "clamp" }));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

export const Film: React.FC = () => (
  <AbsoluteFill style={{ background: "#0b1018" }}>
    {manifest.scenes.map((s, i) => {
      const Scene = SCENES[s.id];
      return (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}>
          <SceneProvider value={{ id: s.id, say: s.say, lead: s.lead, voice: s.voice, dur: s.dur, clipFrom: (s as { clipFrom?: number }).clipFrom }}>
            <Fade dur={s.dur} first={i === 0} last={i === manifest.scenes.length - 1}>{Scene ? <Scene /> : null}</Fade>
          </SceneProvider>
          <Sequence from={s.lead}><Audio src={staticFile(s.voiceFile)} /></Sequence>
        </Sequence>
      );
    })}
  </AbsoluteFill>
);

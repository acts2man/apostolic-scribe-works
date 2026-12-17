import React from "react";
import { AbsoluteFill, Composition, interpolate, useCurrentFrame } from "remotion";
const Test: React.FC = () => { const f = useCurrentFrame(); return <AbsoluteFill style={{ background: "#1a2332", color: "#d9b46a", justifyContent: "center", alignItems: "center", fontSize: 120, opacity: interpolate(f, [0, 20], [0, 1]) }}>MinistryOS</AbsoluteFill>; };
export const Root: React.FC = () => <Composition id="Test" component={Test} durationInFrames={30} fps={30} width={1920} height={1080} />;

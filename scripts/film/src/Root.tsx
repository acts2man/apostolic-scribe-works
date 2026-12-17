import React from "react";
import { Composition } from "remotion";
import manifest from "./manifest.json";
import { Film } from "./Film";

export const Root: React.FC = () => (
  <>
    <Composition id="Film" component={Film} durationInFrames={manifest.total} fps={30} width={1920} height={1080} />
  </>
);

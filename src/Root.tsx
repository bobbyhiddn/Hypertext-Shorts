import React from "react";
import { Composition, staticFile } from "remotion";
import { Short } from "./short/Short";
import type { Timeline } from "./types";

// The build passes the episode's timeline as a prop. In the Studio
// (npm run studio -- <episode>), it is read from the episode's public/timeline.json.
export const RemotionRoot: React.FC = () => (
  <Composition
    id="Short"
    component={Short as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={1800}
    defaultProps={{ timeline: null as unknown as Timeline }}
    calculateMetadata={async ({ props }) => {
      const timeline: Timeline = (props as any).timeline ?? (await fetch(staticFile("timeline.json")).then((r) => r.json()));
      return { durationInFrames: timeline.durationInFrames, fps: timeline.fps, width: timeline.width, height: timeline.height, props: { timeline } };
    }}
  />
);

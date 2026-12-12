import React from "react";
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, LowerThird } from "../components/Captions";
import { EverydayScene, GameScene, GreekScene, HebrewScene, HookScene, WordScene } from "../components/Scenes";
import { Grid, Overlay, Sky, Starfield, Tunnel } from "../components/World";
import "../fonts";
import { clamp, segment, windowed } from "../lib";
import { PALETTES } from "../theme";
import type { Timeline } from "../types";

export const Short: React.FC<{ timeline: Timeline }> = ({ timeline: tl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const p = PALETTES[tl.look.palette] ?? PALETTES.dawn;
  const lang = ["hebrew", "greek"].map((id) => segment(tl, id));
  const tunnel = Math.max(...lang.map((s) => windowed(t, s.start, s.end, 0.8, 0.6))) * (tl.look.tunnel === "rings" ? 1 : 0);
  const dimSun = Math.max(tunnel, windowed(t, segment(tl, "game").start, tl.duration + 1, 0.6, 0.1) * 0.6);
  const flash = interpolate(t, [tl.warp.end - 0.25, tl.warp.end - 0.05, tl.warp.end + 0.35], [0, 0.85, 0], clamp);
  const s = (sec: number) => Math.round(sec * fps);
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <Sky p={p} dimSun={dimSun} />
      <Starfield p={p} tl={tl} seed={tl.look.seed} />
      <Grid p={p} tl={tl} />
      <Tunnel p={p} t={t} opacity={tunnel} />
      <HookScene tl={tl} t={t} p={p} />
      <WordScene tl={tl} t={t} p={p} />
      <HebrewScene tl={tl} t={t} p={p} />
      <GreekScene tl={tl} t={t} p={p} />
      <EverydayScene tl={tl} t={t} p={p} />
      <GameScene tl={tl} t={t} p={p} />
      <LowerThird tl={tl} t={t} p={p} />
      <Captions tl={tl} t={t} p={p} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 540px 700px, #ffffff, ${p.cyan} 40%, transparent 75%)`, opacity: flash }} />
      <Overlay tl={tl} />

      {tl.segments.flatMap((sg) => sg.lines).map((l) => (
        <Sequence key={l.id} from={s(l.start)} durationInFrames={s(l.end - l.start) + 2} layout="none">
          <Audio src={staticFile(l.audio)} />
        </Sequence>
      ))}
      {tl.sfx.map((x, i) => (
        <Sequence key={`sfx${i}`} from={Math.max(0, s(x.at))} layout="none">
          <Audio src={staticFile(x.src)} volume={x.gain} />
        </Sequence>
      ))}
      {tl.music && (
        <Audio
          src={staticFile(tl.music.src)}
          volume={(f) => tl.music!.gain * interpolate(f, [0, s(1.5), s(tl.duration - 2), s(tl.duration)], [0, 1, 1, 0], clamp)}
        />
      )}
    </AbsoluteFill>
  );
};

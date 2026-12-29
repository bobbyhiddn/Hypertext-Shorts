/** Everything you hear: the voice, the picture's sound cues, and the music ducking under the voice. */
import React from "react";
import { Audio, interpolate, Sequence, staticFile, useVideoConfig } from "remotion";
import { clamp } from "../lib";
import type { Timeline } from "../types";
import { allLines } from "./storyboard";

export type Cue = { src: string; at: number; gain: number };

/** `under`: from and to when the camera is under water. The track then plays through its muffled copy (music.under). */
export const Sound: React.FC<{ tl: Timeline; cues: Cue[]; under?: [number, number] }> = ({ tl, cues, under }) => {
  const { fps } = useVideoConfig(), s = (sec: number) => Math.round(sec * fps), lines = allLines(tl), m = tl.music;
  // duck under the narration: dip as a line starts, come back up in the gaps
  const duck = (tt: number) => 1 - (1 - (m?.duck ?? 0.4)) * Math.max(0, ...lines.map((l) => interpolate(tt, [l.start - 0.3, l.start, l.end, l.end + 0.6], [0, 1, 1, 0], clamp)));
  const wet = (tt: number) => (under && m?.under ? interpolate(tt, [under[0] - 0.05, under[0] + 0.25, under[1] - 0.15, under[1] + 0.05], [0, 1, 1, 0], clamp) : 0);
  const m0 = m ? (m.start === "warp" ? tl.warp.start : m.start ?? 0) : 0; // the cold open can stay dry; the music comes in with the jump
  const level = (f: number) => { const tt = m0 + f / fps; return m!.gain * duck(tt) * interpolate(tt, [m0, m0 + 1.5, tl.duration - 2, tl.duration], [0, 1, 1, 0], clamp); };
  return (
    <>
      {tl.narration && <Sequence from={s(tl.narration.at)} layout="none"><Audio src={staticFile(tl.narration.src)} /></Sequence>}
      {!tl.narration && lines.filter((l) => l.audio).map((l) => (
        <Sequence key={l.id} from={s(l.start)} durationInFrames={s(l.end - l.start) + 2} layout="none"><Audio src={staticFile(l.audio)} /></Sequence>
      ))}
      {cues.map((x, i) => <Sequence key={`sfx${i}`} from={Math.max(0, s(x.at))} layout="none"><Audio src={staticFile(x.src)} volume={x.gain} /></Sequence>)}
      {m && m.pre && m0 > 0 && (
        // a soft bed under the cold open: the track's opening bars, quiet, fading out across the warp as the track proper starts from the top
        <Sequence from={0} durationInFrames={s(m0 + 0.8)} layout="none"><Audio src={staticFile(m.src)} volume={(f) => m.pre! * duck(f / fps) * interpolate(f / fps, [0, 2, m0 - 0.6, m0 + 0.8], [0, 1, 1, 0], clamp)} /></Sequence>
      )}
      {m && <Sequence from={s(m0)} layout="none"><Audio src={staticFile(m.src)} volume={(f) => level(f) * (1 - wet(m0 + f / fps))} /></Sequence>}
      {m?.under && under && <Sequence from={s(m0)} layout="none"><Audio src={staticFile(m.under)} volume={(f) => level(f) * 1.35 * wet(m0 + f / fps)} /></Sequence>}
    </>
  );
};

/**
 * The Short: one continuous camera move through a synthwave world, keyed to the narration.
 * Stations (src/short/Stations.tsx) stand along the path; the storyboard (storyboard.ts) is the move.
 */
import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { PullQuote } from "../components/PullQuote";
import { Captions, LowerThird } from "../components/Captions";
import { Chip } from "../components/Text";
import { Overlay } from "../components/World";
import { Floor, Gates, Sky, Stars } from "../engine/Backdrop";
import { camAt } from "../engine/camera";
import type { Run } from "../engine/Glyphs";
import { Stage } from "../engine/Stage";
import { clamp } from "../lib";
import { PALETTES } from "../theme";
import type { Timeline } from "../types";
import { VerseStation } from "./Stations";
import { Illustrations, PlateRail } from "./Illustrations";
import { DeepShort } from "./deep";
import { EndCard } from "./EndCard";
import { Sound } from "./Sound";
import { TitleCard } from "./TitleCard";
import { allLines, at, line } from "./storyboard";
import { worldFor } from "./worlds";

const win = (t: number, a: number, b: number, fi = 0.5, fo = 0.5) =>
  Math.min(interpolate(t, [a, a + fi], [0, 1], clamp), interpolate(t, [b - fo, b], [1, 0], clamp));

function useGlyphs() {
  const [g, setG] = useState<Record<string, Run> | null>(null);
  const [handle] = useState(() => delayRender("glyphs"));
  useEffect(() => {
    fetch(staticFile("glyphs.json"))
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}))
      .then((j) => { setG(j); continueRender(handle); });
  }, [handle]);
  return g;
}

/** Episodes drawn by the neon renderer (src/neon) bring their own film; the earlier ones share the stage below. */
const NEON: Record<string, React.FC<{ timeline: Timeline }>> = { deep: DeepShort };
export const Short: React.FC<{ timeline: Timeline }> = ({ timeline }) => {
  const Film = NEON[timeline.id.replace(/^\d+-/, "")] ?? StageShort;
  return <Film timeline={timeline} />;
};

const StageShort: React.FC<{ timeline: Timeline }> = ({ timeline: tl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const p = PALETTES[tl.look.palette] ?? PALETTES.dawn;
  const g = useGlyphs();
  const world = useMemo(() => worldFor(tl), [tl]);
  const keys = useMemo(() => world.cameraKeys(tl), [tl, world]);
  const gs = useMemo(() => world.gates(tl, p.accent, p.cyan, p.grid), [tl, p, world]);
  const cues = useMemo(() => [...world.sfx(tl), ...tl.sfx], [tl, world]);
  if (!g) return null;
  const cam = camAt(keys, t), prev = camAt(keys, t - 1 / fps);
  const ctx = { tl, t, p, g };

  // sky and floor: each world says when the sun is up, the floor shows and dawn comes
  const { sun, floor, dawn } = world.sky(tl, t);
  const beat = 60 / 100; // the music's 100 bpm
  const pulse = 0.5 + 0.5 * Math.cos(((t % beat) / beat) * Math.PI * 2);
  const flash = interpolate(t, [tl.warp.end - 0.25, tl.warp.end - 0.05, tl.warp.end + 0.35], [0, 0.85, 0], clamp);
  const lines = allLines(tl);

  return (
    <AbsoluteFill style={{ background: p.skyTop, overflow: "hidden" }}>
      <Sky cam={cam} p={p} sun={sun} floor={floor} />
      <Stars cam={cam} prev={prev} p={p} seed={tl.look.seed} opacity={1 - 0.5 * dawn} />
      <Floor cam={cam} p={p} opacity={floor} pulse={pulse} />
      <Gates cam={cam} gates={gs} />
      <Stage cam={cam}>
        <Illustrations tl={tl} t={t} p={p} keys={keys} only="backdrop" />
        <VerseStation {...ctx} />
        <TitleCard {...ctx} />
        <world.Stations {...ctx} />
      </Stage>
      {/* plates in the lower band get their own layer, so station geometry (the vault, the floor plan) never hides them */}
      <Stage cam={cam}>
        <Illustrations tl={tl} t={t} p={p} keys={keys} only="upper" />
      </Stage>

      {/* HUD */}
      <PlateRail tl={tl} t={t} p={p} until={line(tl, "gm1").start} />
      {t < line(tl, "gm2").start && <LowerThird tl={tl} t={t} p={p} />}
      {lines.filter((l) => l.chip).map((l) => (
        <Chip key={`c${l.id}`} text={l.chip!.toUpperCase()} t={t} at={l.start + 0.15} out={l.end + 0.2} y={330} p={p} />
      ))}
      {(tl.design.pullquotes ?? []).map((q: any, i: number) => {
        const when = (w: { line: string; word?: string }) =>
          w.word === "end" ? line(tl, w.line).end : w.word ? at(tl, w.line, new RegExp(`^${w.word}`)) : line(tl, w.line).start;
        return <PullQuote key={`pq${i}`} q={q} t={t} p={p} from={when(q.from)} until={when(q.until)} keyAt={q.key_at ? when(q.key_at) : when(q.from)} />;
      })}
      <Captions tl={{ ...tl, segments: tl.segments.map((sg) => ({ ...sg, lines: sg.lines.filter((l) => !l.quote) })) }} t={t} p={p} />
      <EndCard tl={tl} t={t} p={p} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 540px 1000px, #ffffff, ${p.cyan} 40%, transparent 75%)`, opacity: flash }} />
      <Overlay tl={tl} />

      <Sound tl={tl} cues={cues} />
    </AbsoluteFill>
  );
};


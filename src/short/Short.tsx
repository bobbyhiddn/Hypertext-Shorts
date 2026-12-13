/**
 * The Short: one continuous camera move through a synthwave world, keyed to the narration.
 * Stations (src/short/Stations.tsx) stand along the path; the storyboard (storyboard.ts) is the move.
 */
import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { PullQuote } from "../components/PullQuote";
import { Captions, LowerThird } from "../components/Captions";
import { Chip } from "../components/Text";
import { Overlay } from "../components/World";
import { Floor, Gates, Sky, Stars } from "../engine/Backdrop";
import { camAt } from "../engine/camera";
import type { Run } from "../engine/Glyphs";
import { Stage } from "../engine/Stage";
import { FONT } from "../fonts";
import { clamp } from "../lib";
import { PALETTES } from "../theme";
import type { Timeline } from "../types";
import { EverydayStation, ForgeStation, GreekStation, HebrewStation, SkillWord, VerseStation, WordStation } from "./Stations";
import { Illustrations, PlateRail } from "./Illustrations";
import { TitleCard } from "./TitleCard";
import { allLines, at, cameraKeys, gates, line, sfx } from "./storyboard";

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

export const Short: React.FC<{ timeline: Timeline }> = ({ timeline: tl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const p = PALETTES[tl.look.palette] ?? PALETTES.dawn;
  const g = useGlyphs();
  const keys = useMemo(() => cameraKeys(tl), [tl]);
  const gs = useMemo(() => gates(tl, p.accent, p.cyan, p.grid), [tl, p]);
  const cues = useMemo(() => [...sfx(tl), ...tl.sfx], [tl]);
  if (!g) return null;
  const cam = camAt(keys, t), prev = camAt(keys, t - 1 / fps);
  const ctx = { tl, t, p, g };

  // sky and floor: the sun rises on the intro, the floor shows under the tabernacle, and dawn comes for the Everyday
  const S = (id: string) => line(tl, id).start;
  const intro = win(t, S("intro") - 0.3, tl.warp.end + 0.2, 0.8, 0.4);
  const plan = win(t, line(tl, "he3").start - 0.4, line(tl, "he4").start + 0.4, 0.6, 0.6);
  const dawn = interpolate(t, [S("ev1") - 0.8, S("ev1") + 0.6], [0, 1], clamp);
  const sun = Math.max(intro, dawn);
  const floor = Math.max(intro * 0.9, plan, dawn);
  const beat = 60 / 100; // the music's 100 bpm
  const pulse = 0.5 + 0.5 * Math.cos(((t % beat) / beat) * Math.PI * 2);
  const flash = interpolate(t, [tl.warp.end - 0.25, tl.warp.end - 0.05, tl.warp.end + 0.35], [0, 0.85, 0], clamp);
  const s = (sec: number) => Math.round(sec * fps);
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
        <WordStation {...ctx} />
        <HebrewStation {...ctx} />
        <SkillWord {...ctx} />
        <GreekStation {...ctx} />
        <EverydayStation {...ctx} />
        <ForgeStation {...ctx} />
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

      {/* sound */}
      {tl.narration && (
        <Sequence from={s(tl.narration.at)} layout="none">
          <Audio src={staticFile(tl.narration.src)} />
        </Sequence>
      )}
      {!tl.narration && lines.filter((l) => l.audio).map((l) => (
        <Sequence key={l.id} from={s(l.start)} durationInFrames={s(l.end - l.start) + 2} layout="none">
          <Audio src={staticFile(l.audio)} />
        </Sequence>
      ))}
      {cues.map((x, i) => (
        <Sequence key={`sfx${i}`} from={Math.max(0, s(x.at))} layout="none">
          <Audio src={staticFile(x.src)} volume={x.gain} />
        </Sequence>
      ))}
      {tl.music && (() => {
        const m = tl.music!;
        const m0 = m.start === "warp" ? tl.warp.start : m.start ?? 0; // the cold open can stay dry; the music comes in with the jump
        return (
          <>
          {m.pre && m0 > 0 && (
            // a soft bed under the cold open: the track's opening bars, quiet, fading out across the warp
            // as the track proper starts from the top
            <Sequence from={0} durationInFrames={s(m0 + 0.8)} layout="none">
              <Audio src={staticFile(m.src)}
                volume={(f) => {
                  const tt = f / fps;
                  const talk = Math.max(0, ...lines.map((l) => interpolate(tt, [l.start - 0.3, l.start, l.end, l.end + 0.6], [0, 1, 1, 0], clamp)));
                  const duck = 1 - (1 - (m.duck ?? 0.4)) * talk;
                  return m.pre! * duck * interpolate(tt, [0, 2, m0 - 0.6, m0 + 0.8], [0, 1, 1, 0], clamp);
                }} />
            </Sequence>
          )}
          <Sequence from={s(m0)} layout="none">
            <Audio src={staticFile(m.src)}
              volume={(f) => {
                // duck under the narration: dip as a line starts, come back up in the gaps
                const tt = m0 + f / fps;
                const talk = Math.max(0, ...lines.map((l) => interpolate(tt, [l.start - 0.3, l.start, l.end, l.end + 0.6], [0, 1, 1, 0], clamp)));
                const duck = 1 - (1 - (m.duck ?? 0.4)) * talk;
                return m.gain * duck * interpolate(tt, [m0, m0 + 1.5, tl.duration - 2, tl.duration], [0, 1, 1, 0], clamp);
              }} />
          </Sequence>
          </>
        );
      })()}
    </AbsoluteFill>
  );
};

/** The last beat: the game's name and where to find it, over the Tower. */
const EndCard: React.FC<{ tl: Timeline; t: number; p: (typeof PALETTES)["dawn"] }> = ({ tl, t, p }) => {
  const a = line(tl, "gm2").start;
  const o = interpolate(t, [a, a + 0.5], [0, 1], clamp);
  if (o <= 0) return null;
  const name = tl.game.name.toUpperCase();
  const [head, ...rest] = name.split(":");
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 210, textAlign: "center", opacity: o, transform: `translateY(${(1 - o) * -30}px)` }}>
      <div style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: 92, letterSpacing: 10, color: p.text, textShadow: `0 0 12px ${p.grid}, 0 0 40px ${p.grid}` }}>{head}</div>
      {rest.length > 0 && <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 64, letterSpacing: 16, color: p.accent, textShadow: `0 0 14px ${p.accent}` }}>{rest.join(":").trim()}</div>}
      <div style={{ display: "inline-block", marginTop: 26, padding: "12px 30px", borderRadius: 999, border: `2px solid ${p.cyan}`, fontFamily: FONT.mono, fontWeight: 700, fontSize: 30, letterSpacing: 4, color: p.cyan, background: "rgba(6,1,20,0.6)", opacity: interpolate(t, [a + 0.6, a + 1.0], [0, 1], clamp) }}>
        LINK IN THE DESCRIPTION
      </div>
    </div>
  );
};

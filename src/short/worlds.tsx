/**
 * Each episode's world: what stands along the camera path (stations), the camera move itself,
 * the gates, the picture's sound cues and how the sky changes. The cold open, the title card,
 * the plates, captions and end card are shared by every world (Short.tsx).
 * Picked by episode id; an episode without a world of its own uses wisdom's.
 */
import React from "react";
import { interpolate } from "remotion";
import { clamp } from "../lib";
import type { Timeline } from "../types";
import { ChanceStations, chanceCameraKeys, chanceGates, chanceSfx, chanceSky } from "./chance";
import { imageCameraKeys, imageGates, imageSfx, imageSky, ImageStations } from "./image";
import { EverydayStation, ForgeStation, GreekStation, HebrewStation, SkillWord, WordStation, type Ctx } from "./Stations";
import { cameraKeys, gates, line, sfx } from "./storyboard";

export type Sky = { sun: number; floor: number; dawn: number };
export type World = {
  Stations: React.FC<Ctx>;
  cameraKeys: typeof cameraKeys;
  gates: typeof gates;
  sfx: typeof sfx;
  sky: (tl: Timeline, t: number) => Sky;
};

export const win = (t: number, a: number, b: number, fi = 0.5, fo = 0.5) =>
  Math.min(interpolate(t, [a, a + fi], [0, 1], clamp), interpolate(t, [b - fo, b], [1, 0], clamp));

const WisdomStations: React.FC<Ctx> = (ctx) => (
  <>
    <WordStation {...ctx} />
    <HebrewStation {...ctx} />
    <SkillWord {...ctx} />
    <GreekStation {...ctx} />
    <EverydayStation {...ctx} />
    <ForgeStation {...ctx} />
  </>
);

// the sun rises on the intro, the floor shows under the tabernacle, and dawn comes for the Everyday
const wisdomSky = (tl: Timeline, t: number): Sky => {
  const S = (id: string) => line(tl, id).start;
  const intro = win(t, S("intro") - 0.3, tl.warp.end + 0.2, 0.8, 0.4);
  const plan = win(t, line(tl, "he3").start - 0.4, line(tl, "he4").start + 0.4, 0.6, 0.6);
  const dawn = interpolate(t, [S("ev1") - 0.8, S("ev1") + 0.6], [0, 1], clamp);
  return { sun: Math.max(intro, dawn), floor: Math.max(intro * 0.9, plan, dawn), dawn };
};

const WORLDS: Record<string, World> = {
  wisdom: { Stations: WisdomStations, cameraKeys, gates, sfx, sky: wisdomSky },
  chance: { Stations: ChanceStations, cameraKeys: chanceCameraKeys, gates: chanceGates, sfx: chanceSfx, sky: chanceSky },
  image: { Stations: ImageStations, cameraKeys: imageCameraKeys, gates: imageGates, sfx: imageSfx, sky: imageSky },
};

export const worldFor = (tl: Timeline): World => WORLDS[tl.id.replace(/^\d+-/, "")] ?? WORLDS.wisdom;

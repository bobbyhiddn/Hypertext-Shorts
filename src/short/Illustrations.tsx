/**
 * Illustration plates: one linocut print per spoken idea, hung in the world where the camera
 * is looking as the narrator starts to say it. The camera keeps moving, so the plate drifts and
 * the camera passes it; it is pulled like a print (a light bar rolls down it) and fades as the idea ends.
 * Plates come from spec.illustrations and are fetched once into episodes/<id>/art (npm run art).
 */
import React, { useMemo } from "react";
import { Img, interpolate, staticFile } from "remotion";
import { camAt, fromScreen, P, type Cam } from "../engine/camera";
import { Place } from "../engine/Stage";
import { FONT } from "../fonts";
import { clamp } from "../lib";
import type { Plate, Timeline } from "../types";
import { plateTimes } from "./storyboard";

type Pal = { accent: string; cyan: string; grid: string; text: string; dim: string };

/** Where each kind of plate sits on screen when it is hung: centre, distance from the eye, width on screen. */
const SPOT = {
  upper: { sx: 540, sy: 1640, d: 1700, w: 800, dim: 1 }, // the lower band, under the stations and captions
  backdrop: { sx: 540, sy: 900, d: 3400, w: 1500, dim: 0.45 },
} as const;


export const Illustrations: React.FC<{ tl: Timeline; t: number; p: Pal; keys: Parameters<typeof camAt>[0]; only: Plate["place"] }> = ({ tl, t, p, keys, only }) => {
  const plates = useMemo(() => (tl.illustrations ?? []).filter((pl) => (pl.place ?? "upper") === only).map((pl) => {
    const { start, end } = plateTimes(tl, pl);
    const spot = SPOT[pl.place] ?? SPOT.upper;
    return { pl, start, end, spot, k: spot.d / P };
  }), [tl, only]);

  return (
    <>
      {plates.map(({ pl, start, end, spot, k }) => {
        if (t < start - 0.1 || t > end + 0.1) return null;
        // it travels with the camera, so a fast flight never throws it out of frame
        const cam: Cam = camAt(keys, t);
        const life = (t - start) / Math.max(0.1, end - start);
        // a slow float across its life: it slides a little, turns a little and comes closer, so it reads as an object in the world
        const pos = fromScreen(cam, spot.sx + 36 * (0.5 - life), spot.sy, spot.d * (1 - 0.08 * life));
        const tilt = 7 * (0.5 - life);
        const o = Math.min(interpolate(t, [start, start + 0.35], [0, 1], clamp), interpolate(t, [end - 0.5, end], [1, 0], clamp)) * spot.dim;
        const pull = interpolate(t, [start, start + 0.8], [0, 1], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 3) });
        const W = spot.w * k;
        const Hh = W * (893 / 1600);
        const pad = 14 * k;
        return (
          <Place key={pl.id} x={pos.x} y={pos.y} z={pos.z} rx={cam.rx} ry={cam.ry + tilt} rz={cam.rz} opacity={o} far={20000} flat>
            <div style={{ width: W + pad * 2, padding: pad, background: "rgba(10,3,30,0.82)", border: `${2 * k}px solid ${p.accent}`, boxShadow: `0 0 ${24 * k}px ${p.grid}, inset 0 0 ${10 * k}px rgba(0,0,0,0.8)` }}>
              <div style={{ position: "relative", width: W, height: Hh, overflow: "hidden" }}>
                <Img src={staticFile(pl.src)} style={{ width: W, height: Hh, objectFit: "cover", display: "block", clipPath: `inset(0 0 ${(1 - pull) * 100}% 0)` }} />
                {pull < 1 && (
                  <div style={{ position: "absolute", left: 0, right: 0, top: `${pull * 100}%`, height: 10 * k, transform: "translateY(-50%)", background: `linear-gradient(90deg, transparent, ${p.cyan}, #ffffff, ${p.cyan}, transparent)`, boxShadow: `0 0 ${30 * k}px ${p.cyan}` }} />
                )}
                {pl.caption && spot.dim === 1 && (
                <div style={{ position: "absolute", left: 0, bottom: 0, padding: `${6 * k}px ${12 * k}px`, background: "rgba(10,3,30,0.85)", fontFamily: FONT.mono, fontWeight: 700, fontSize: 22 * k, letterSpacing: 2 * k, color: p.accent, whiteSpace: "nowrap", opacity: interpolate(t, [start + 0.5, start + 0.9], [0, 1], clamp) }}>
                  {pl.caption.toUpperCase()}
                </div>
                )}
              </div>
            </div>
          </Place>
        );
      })}
    </>
  );
};

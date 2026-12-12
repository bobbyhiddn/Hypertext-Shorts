/**
 * Illustration plates: one linocut print per spoken idea, laid out as a timeline.
 *
 * A rail runs along the foot of the frame with a mark for every plate, placed by when it comes in the
 * episode. As the narrator starts an idea, its plate rises out of its mark, is pulled like a print
 * (a light bar rolls down it), hangs above the mark in the lower band, then sinks back into the rail
 * and the mark stays lit. So each plate sits further along than the last, left to right, and the
 * rail shows where the episode is. Plates stay below the captions at all times.
 *
 * The plates live in the 3D world (they tilt and float with the camera); the rail is drawn flat.
 * Plates come from spec.illustrations and are fetched once into episodes/<id>/art (npm run art).
 */
import React, { useMemo } from "react";
import { Easing, Img, interpolate, staticFile } from "remotion";
import { camAt, fromScreen, P, type Cam } from "../engine/camera";
import { Place } from "../engine/Stage";
import { FONT } from "../fonts";
import { clamp } from "../lib";
import type { Plate, Timeline } from "../types";
import { plateTimes } from "./storyboard";

type Pal = { accent: string; cyan: string; grid: string; text: string; dim: string };
type Keys = Parameters<typeof camAt>[0];

/** The lower band: captions end above BAND_TOP (see Captions.tsx), the rail runs at RAIL_Y. */
export const BAND_TOP = 1450;
export const RAIL_Y = 1884;
const RAIL_X0 = 80, RAIL_X1 = 1000;
const PLATE_W = 640, ASPECT = 893 / 1600, D = 1700;
const BACKDROP = { sx: 540, sy: 900, d: 3400, w: 1500, dim: 0.45 };

const out = Easing.out(Easing.cubic), inOut = Easing.inOut(Easing.cubic);

function usePlates(tl: Timeline) {
  return useMemo(() => (tl.illustrations ?? []).map((pl, i, all) => {
    const { start, end } = plateTimes(tl, pl);
    // a callback rises from the mark of the plate it brings back
    const orig = pl.echo ? all.find((x) => x.id === pl.echo) : undefined;
    const tick = RAIL_X0 + (RAIL_X1 - RAIL_X0) * ((orig ? plateTimes(tl, orig).start : start) / tl.duration);
    // hang above its own mark, kept inside the frame; alternate plates sit a little higher or lower and lean the other way
    const half = PLATE_W / 2 + 55;
    const cx = Math.min(1080 - half, Math.max(half, tick));
    const cy = BAND_TOP + (RAIL_Y - 40 - BAND_TOP) / 2 + (i % 2 ? -10 : 10);
    const lean = i % 2 ? -7 : 7;
    return { pl, i, start, end, tick, cx, cy, lean };
  }), [tl]);
}

/** The plates themselves, in the world. `only` picks the timeline plates or the dimmed backdrop ones. */
export const Illustrations: React.FC<{ tl: Timeline; t: number; p: Pal; keys: Keys; only: Plate["place"] }> = ({ tl, t, p, keys, only }) => {
  const plates = usePlates(tl).filter((x) => (x.pl.place ?? "upper") === only);
  const rise = (x: { start: number; end: number }) =>
    interpolate(t, [x.start, x.start + 0.55], [0, 1], { ...clamp, easing: out }) * (1 - interpolate(t, [x.end - 0.45, x.end], [0, 1], { ...clamp, easing: inOut }));
  // two plates up at once (a callback beside the plate it pairs with): they share the band, side by side in rail order
  const live = only === "upper" ? plates.filter((x) => t >= x.start && t <= x.end).sort((a, b) => a.tick - b.tick) : [];
  const pair = live.length === 2 ? Math.min(rise(live[0]), rise(live[1])) : 0;
  return (
    <>
      {plates.map(({ pl, start, end, tick, cx: soloX, cy, lean }) => {
        if (t < start - 0.1 || t > end + 0.1) return null;
        const cam: Cam = camAt(keys, t); // travels with the camera, so a fast flight never throws it out of frame
        const life = (t - start) / Math.max(0.1, end - start);
        const backdrop = pl.place === "backdrop";
        // rise out of the rail mark, hang, sink back into it
        const up = interpolate(t, [start, start + 0.55], [0, 1], { ...clamp, easing: out });
        const down = interpolate(t, [end - 0.45, end], [0, 1], { ...clamp, easing: inOut });
        const k = backdrop ? 1 : up * (1 - down);
        const side = live.indexOf(live.find((x) => x.pl.id === pl.id)!);
        const cx = pair > 0 && side >= 0 ? soloX + ((side === 0 ? 290 : 790) - soloX) * pair : soloX;
        const sx = backdrop ? BACKDROP.sx : tick + (cx + 14 * (0.5 - life) - tick) * k;
        const sy = backdrop ? BACKDROP.sy : RAIL_Y + (cy - 50 * (side >= 0 ? pair : 0) - RAIL_Y) * k;
        const d = backdrop ? BACKDROP.d : D * (1 - 0.06 * life);
        const pos = fromScreen(cam, sx, sy, d);
        const s = d / P; // world px per screen px at this depth
        const shrink = 1 - 0.32 * (side >= 0 ? pair : 0);
        const W = (backdrop ? BACKDROP.w : PLATE_W * shrink) * s;
        const Hh = W * ASPECT, pad = 12 * s;
        const o = backdrop
          ? Math.min(interpolate(t, [start, start + 0.35], [0, 1], clamp), interpolate(t, [end - 0.5, end], [1, 0], clamp)) * BACKDROP.dim
          : Math.min(1, k * 1.6);
        const pull = interpolate(t, [start + 0.15, start + 0.95], [0, 1], { ...clamp, easing: out });
        const ry = cam.ry + (backdrop ? 0 : lean * (0.6 + 0.4 * (1 - life)));
        return (
          <Place key={pl.id} x={pos.x} y={pos.y} z={pos.z} rx={cam.rx} ry={ry} rz={cam.rz} scale={backdrop ? 1 : 0.18 + 0.82 * k} opacity={o} far={20000} flat>
            <div style={{ width: W + pad * 2, padding: pad, background: "rgba(10,3,30,0.85)", border: `${2 * s}px solid ${p.accent}`, boxShadow: `0 0 ${22 * s}px ${p.grid}, inset 0 0 ${10 * s}px rgba(0,0,0,0.8)` }}>
              <div style={{ position: "relative", width: W, height: Hh, overflow: "hidden" }}>
                <Img src={staticFile(pl.src)} style={{ width: W, height: Hh, objectFit: "cover", display: "block", clipPath: `inset(0 0 ${(1 - pull) * 100}% 0)` }} />
                {pull > 0 && pull < 1 && (
                  <div style={{ position: "absolute", left: 0, right: 0, top: `${pull * 100}%`, height: 9 * s, transform: "translateY(-50%)", background: `linear-gradient(90deg, transparent, ${p.cyan}, #ffffff, ${p.cyan}, transparent)`, boxShadow: `0 0 ${28 * s}px ${p.cyan}` }} />
                )}
                {pl.caption && !backdrop && (
                  <div style={{ position: "absolute", left: 0, bottom: 0, padding: `${5 * s}px ${11 * s}px`, background: "rgba(10,3,30,0.85)", fontFamily: FONT.mono, fontWeight: 700, fontSize: 20 * s * shrink, letterSpacing: 2 * s * shrink, color: p.accent, whiteSpace: "nowrap", opacity: interpolate(t, [start + 0.6, start + 1.0], [0, 1], clamp) }}>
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

/** The rail: one mark per plate, lit once its idea has been spoken, with a stem up to the plate that is showing. */
export const PlateRail: React.FC<{ tl: Timeline; t: number; p: Pal; until: number }> = ({ tl, t, p, until }) => {
  const plates = usePlates(tl);
  if (!plates.length) return null;
  const first = plates[0].start;
  const o = Math.min(interpolate(t, [first, first + 0.6], [0, 1], clamp), interpolate(t, [until - 0.6, until], [1, 0], clamp));
  if (o <= 0) return null;
  const head = RAIL_X0 + (RAIL_X1 - RAIL_X0) * Math.min(1, t / tl.duration);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: o }}>
      <line x1={RAIL_X0} y1={RAIL_Y} x2={RAIL_X1} y2={RAIL_Y} stroke={p.dim} strokeOpacity={0.35} strokeWidth={2} />
      <line x1={RAIL_X0} y1={RAIL_Y} x2={head} y2={RAIL_Y} stroke={p.accent} strokeOpacity={0.8} strokeWidth={3} style={{ filter: `drop-shadow(0 0 6px ${p.accent})` }} />
      {plates.map(({ pl, start, end, tick, cx, cy }) => {
        const on = t >= start, live = t >= start && t <= end;
        const k = interpolate(t, [start, start + 0.55, end - 0.45, end], [0, 1, 1, 0], clamp);
        return (
          <g key={pl.id}>
            {live && pl.place !== "backdrop" && (
              <line x1={tick} y1={RAIL_Y} x2={tick + (cx - tick) * k} y2={RAIL_Y + (cy + 150 - RAIL_Y) * k} stroke={p.cyan} strokeOpacity={0.7 * k} strokeWidth={2} />
            )}
            {(!pl.echo || live) && <circle cx={tick} cy={RAIL_Y} r={live ? 9 : 6} fill={live ? p.cyan : on ? p.accent : "transparent"} stroke={on ? (live ? p.cyan : p.accent) : p.dim} strokeOpacity={on ? 1 : 0.5} strokeWidth={2}
              style={{ filter: live ? `drop-shadow(0 0 8px ${p.cyan})` : undefined }} />}
          </g>
        );
      })}
      <circle cx={head} cy={RAIL_Y} r={4} fill="#ffffff" />
    </svg>
  );
};

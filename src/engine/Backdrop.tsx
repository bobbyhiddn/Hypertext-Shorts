import React, { useMemo } from "react";
import { random } from "remotion";
import type { Palette } from "../theme";
import { fog, H, OX, project, W, type Cam } from "./camera";

export const FLOOR = 700; // world y of the grid floor
const G = 240;            // grid spacing
const FAR = 17000;

/** Sky gradient, sun and floor fill. The horizon and sun follow the camera, so they parallax correctly. */
export const Sky: React.FC<{ cam: Cam; p: Palette; sun: number; floor: number }> = ({ cam, p, sun, floor }) => {
  const a = project(cam, cam.x - 1e7, FLOOR, cam.z - 1e8);
  const b = project(cam, cam.x + 1e7, FLOOR, cam.z - 1e8);
  const v = project(cam, cam.x, cam.y, cam.z - 1e8);
  const hy = a && b ? (a.sy + b.sy) / 2 : 1000;
  const slope = a && b ? (b.sy - a.sy) / (b.sx - a.sx) : 0;
  const yAt = (x: number) => (a ? a.sy + slope * (x - a.sx) : hy);
  const sx = v?.sx ?? OX;
  const r = 300;
  const sunY = yAt(sx) - 30;
  const floorPoly = `-200,${yAt(-200)} ${W + 200},${yAt(W + 200)} ${W + 200},${H + 400} -200,${H + 400}`;
  const top = Math.max(-400, hy - 1400);
  return (
    <svg width={W} height={H} style={{ position: "absolute" }}>
      <defs>
        <linearGradient id="skyg" gradientUnits="userSpaceOnUse" x1="0" y1={top} x2="0" y2={hy}>
          <stop offset="0" stopColor={p.skyTop} />
          <stop offset="0.62" stopColor={p.skyMid} />
          <stop offset="1" stopColor={p.horizon} />
        </linearGradient>
        <linearGradient id="sung" gradientUnits="userSpaceOnUse" x1="0" y1={sunY - r} x2="0" y2={sunY + r}>
          <stop offset="0" stopColor={p.sunA} />
          <stop offset="0.75" stopColor={p.sunB} />
        </linearGradient>
        <radialGradient id="sunglow" gradientUnits="userSpaceOnUse" cx={sx} cy={sunY} r={r * 2.3}>
          <stop offset="0" stopColor={p.sunB} stopOpacity="0.5" />
          <stop offset="1" stopColor={p.sunB} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="floorg" gradientUnits="userSpaceOnUse" x1="0" y1={hy} x2="0" y2={hy + 500}>
          <stop offset="0" stopColor={p.horizon} />
          <stop offset="1" stopColor={p.floor} />
        </linearGradient>
        <clipPath id="sunclip"><rect x={0} y={-2000} width={W} height={Math.max(0, sunY + r + 2000)} /></clipPath>
      </defs>
      <rect x={0} y={-400} width={W} height={H + 800} fill="url(#skyg)" />
      <rect x={0} y={-400} width={W} height={H + 800} fill={p.skyTop} opacity={1 - Math.max(sun, floor) * 0.85} />
      <g opacity={sun} transform={`rotate(${-cam.rz} ${sx} ${sunY})`}>
        <circle cx={sx} cy={sunY} r={r * 2.3} fill="url(#sunglow)" />
        <g clipPath="url(#sunclip)">
          <circle cx={sx} cy={sunY} r={r} fill="url(#sung)" />
          {Array.from({ length: 8 }).map((_, i) => (
            <rect key={i} x={sx - r} y={sunY + 20 + i * 34} width={2 * r} height={3 + i * 2.6} fill={p.horizon} />
          ))}
        </g>
      </g>
      <polygon points={floorPoly} fill="url(#floorg)" opacity={floor} />
    </svg>
  );
};

/** The neon floor grid, drawn line by line through the camera, so it moves with every camera move. */
export const Floor: React.FC<{ cam: Cam; p: Palette; opacity: number; pulse: number }> = ({ cam, p, opacity, pulse }) => {
  if (opacity <= 0.01) return null;
  const lines: React.ReactNode[] = [];
  const z0 = Math.floor((cam.z - 40) / G) * G;
  // across lines (constant z)
  for (let k = 0; k < FAR / G; k++) {
    const z = z0 - k * G;
    const a = project(cam, cam.x - 7000, FLOOR, z), b = project(cam, cam.x + 7000, FLOOR, z);
    if (!a || !b) continue;
    const o = fog(a.d, FAR, 0) * opacity;
    if (o < 0.02) continue;
    const w = Math.max(0.6, 4 * a.s);
    lines.push(<line key={`a${k}`} x1={a.sx} y1={a.sy} x2={b.sx} y2={b.sy} stroke={p.grid} strokeWidth={w * 3.5} opacity={o * 0.22} />);
    lines.push(<line key={`b${k}`} x1={a.sx} y1={a.sy} x2={b.sx} y2={b.sy} stroke={p.grid} strokeWidth={w} opacity={o * (0.75 + 0.25 * pulse)} />);
  }
  // long lines (constant x), cut into pieces so they can fade with distance
  const x0 = Math.round(cam.x / G) * G;
  const cuts = [40, 300, 700, 1300, 2300, 3800, 6000, 9500, FAR];
  for (let j = -26; j <= 26; j++) {
    const x = x0 + j * G;
    for (let c = 0; c < cuts.length - 1; c++) {
      const a = project(cam, x, FLOOR, cam.z - cuts[c]), b = project(cam, x, FLOOR, cam.z - cuts[c + 1]);
      if (!a || !b) continue;
      const o = fog((a.d + b.d) / 2, FAR, 0) * opacity;
      if (o < 0.02) continue;
      const col = j % 3 === 0 ? p.grid2 : p.grid;
      const w = Math.max(0.6, 4 * a.s);
      lines.push(<line key={`l${j}-${c}`} x1={a.sx} y1={a.sy} x2={b.sx} y2={b.sy} stroke={col} strokeWidth={w * 3.5} opacity={o * 0.18} strokeLinecap="round" />);
      lines.push(<line key={`m${j}-${c}`} x1={a.sx} y1={a.sy} x2={b.sx} y2={b.sy} stroke={col} strokeWidth={w} opacity={o * 0.8} strokeLinecap="round" />);
    }
  }
  return <svg width={W} height={H} style={{ position: "absolute" }}>{lines}</svg>;
};

/** Stars in a long tube around the camera path. Their streaks come from the camera's own motion. */
export const Stars: React.FC<{ cam: Cam; prev: Cam; p: Palette; seed: number; opacity?: number }> = ({ cam, prev, p, seed, opacity = 1 }) => {
  const L = 9000;
  const stars = useMemo(
    () => Array.from({ length: 420 }).map((_, i) => ({
      x: (random(`${seed}x${i}`) - 0.5) * 9000,
      y: -300 - random(`${seed}y${i}`) * 4200 + (random(`${seed}q${i}`) < 0.35 ? 3600 : 0),
      u: random(`${seed}z${i}`) * L,
      c: random(`${seed}c${i}`),
      tw: random(`${seed}t${i}`) * 6.28,
    })),
    [seed],
  );
  const out: React.ReactNode[] = [];
  for (const [i, s] of stars.entries()) {
    const d = (((cam.z - s.u) % L) + L) % L;
    const Z = cam.z - d - 80;
    const X = cam.x + ((((s.x - cam.x) % 9000) + 13500) % 9000) - 4500;
    const a = project(cam, X, s.y, Z), b = project(prev, X, s.y, Z);
    if (!a) continue;
    const o = Math.min(1, (L - d) / 2500) * Math.min(1, d / 400) * opacity;
    const col = s.c < 0.15 ? p.accent : s.c < 0.4 ? p.cyan : "#ffffff";
    const len = b ? Math.hypot(a.sx - b.sx, a.sy - b.sy) : 0;
    if (b && len > 3) {
      out.push(<line key={i} x1={b.sx} y1={b.sy} x2={a.sx} y2={a.sy} stroke={col} strokeWidth={Math.min(7, 1 + a.s * 3)} opacity={Math.min(1, o * 1.2)} strokeLinecap="round" />);
    } else {
      out.push(<circle key={i} cx={a.sx} cy={a.sy} r={Math.min(4, 0.7 + a.s * 2.4)} fill={col} opacity={o * (0.65 + 0.35 * Math.sin(s.tw + cam.z * 0.001))} />);
    }
  }
  return <svg width={W} height={H} style={{ position: "absolute" }}>{out}</svg>;
};

export type Gate = { x: number; y: number; z: number; r: number; color: string; opacity: number; sides?: number; spin?: number };

/** Ring gates in the world: the camera flies through them on the way between stations. */
export const Gates: React.FC<{ cam: Cam; gates: Gate[] }> = ({ cam, gates }) => (
  <svg width={W} height={H} style={{ position: "absolute" }}>
    {gates.map((g, i) => {
      const c = project(cam, g.x, g.y, g.z, 40);
      if (!c || g.opacity <= 0) return null;
      const o = fog(c.d, 12000, 40) * g.opacity * Math.min(1, (c.d - 40) / 400);
      const r = g.r * c.s;
      if (o < 0.01 || r > 4000) return null;
      const w = Math.max(1, 10 * c.s);
      const n = g.sides ?? 0;
      const shape = (sw: number, op: number) => n
        ? <polygon points={Array.from({ length: n }).map((_, k) => { const a = (k / n) * 2 * Math.PI + (g.spin ?? 0); return `${c.sx + r * Math.cos(a)},${c.sy + r * Math.sin(a)}`; }).join(" ")} fill="none" stroke={g.color} strokeWidth={sw} opacity={op} strokeLinejoin="round" />
        : <circle cx={c.sx} cy={c.sy} r={r} fill="none" stroke={g.color} strokeWidth={sw} opacity={op} />;
      return <g key={i}>{shape(w * 4, o * 0.2)}{shape(w, o)}</g>;
    })}
  </svg>
);

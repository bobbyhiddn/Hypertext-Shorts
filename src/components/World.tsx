import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, ease } from "../lib";
import { CENTER, HORIZON, type Palette } from "../theme";
import type { Timeline } from "../types";

/** Star speed over time: slow drift, a hard surge through the warp, faster cruising in the language segments. */
function starSpeed(tl: Timeline, t: number) {
  const { start, end } = tl.warp;
  const lang = tl.segments.filter((s) => s.id === "hebrew" || s.id === "greek");
  let base = 0.018;
  for (const s of lang) base = Math.max(base, 0.018 + 0.03 * Math.min(ease(t, s.start, s.start + 1), 1 - ease(t, s.end - 0.6, s.end)));
  const surge = t < start ? 0 : t < end ? Math.sin(Math.PI * ((t - start) / (end - start))) ** 0.7 : 0;
  const after = t >= end ? Math.exp(-(t - end) * 4) * 0.25 : 0;
  return base + 0.9 * surge + after;
}

export const Sky: React.FC<{ p: Palette; dimSun: number }> = ({ p, dimSun }) => (
  <AbsoluteFill>
    <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, ${p.skyTop} 0%, ${p.skyMid} 45%, ${p.horizon} ${(HORIZON / 1920) * 100}%, ${p.floor} ${(HORIZON / 1920) * 100}%)` }} />
    <svg width={1080} height={1920} style={{ position: "absolute", opacity: 0.9 - 0.55 * dimSun }}>
      <defs>
        <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sunA} />
          <stop offset="1" stopColor={p.sunB} />
        </linearGradient>
        <mask id="stripes">
          <rect x={0} y={0} width={1080} height={HORIZON} fill="white" />
          {Array.from({ length: 7 }).map((_, i) => {
            const y = HORIZON - 170 + i * 26;
            return <rect key={i} x={0} y={y} width={1080} height={4 + i * 2.2} fill="black" />;
          })}
        </mask>
        <radialGradient id="glow">
          <stop offset="0" stopColor={p.sunB} stopOpacity="0.55" />
          <stop offset="1" stopColor={p.sunB} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={540} cy={HORIZON} r={560} fill="url(#glow)" />
      <circle cx={540} cy={HORIZON - 40} r={300} fill="url(#sun)" mask="url(#stripes)" />
    </svg>
  </AbsoluteFill>
);

export const Grid: React.FC<{ p: Palette; tl: Timeline }> = ({ p, tl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // integrate grid speed so slowing down never jumps backwards
  const phase = useMemo(() => {
    let acc = 0;
    for (let f = 0; f <= frame; f++) acc += (0.5 + 6 * starSpeed(tl, f / fps)) / fps;
    return acc % 1;
  }, [frame, fps, tl]);
  const rows = 22;
  const h = 1920 - HORIZON;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <defs>
        <linearGradient id="floorfade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.horizon} stopOpacity="0.6" />
          <stop offset="0.25" stopColor={p.floor} stopOpacity="0" />
        </linearGradient>
        <filter id="neon" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <g filter="url(#neon)">
        {Array.from({ length: rows }).map((_, i) => {
          const u = (i + phase) / rows;
          const y = HORIZON + h * Math.pow(u, 2.3);
          return <line key={`h${i}`} x1={0} x2={1080} y1={y} y2={y} stroke={p.grid} strokeWidth={1 + 3 * u} opacity={0.15 + 0.75 * u} />;
        })}
        {Array.from({ length: 25 }).map((_, j) => {
          const xb = 540 + (j - 12) * 210;
          return <line key={`v${j}`} x1={540 + (j - 12) * 6} y1={HORIZON} x2={xb} y2={1920} stroke={j % 2 ? p.grid : p.grid2} strokeWidth={2} opacity={0.55} />;
        })}
      </g>
      <rect x={0} y={HORIZON} width={1080} height={h} fill="url(#floorfade)" />
      <line x1={0} x2={1080} y1={HORIZON} y2={HORIZON} stroke={p.sunA} strokeWidth={2} opacity={0.6} />
    </svg>
  );
};

export const Starfield: React.FC<{ p: Palette; tl: Timeline; seed: number }> = ({ p, tl, seed }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const stars = useMemo(
    () => Array.from({ length: 280 }).map((_, i) => ({
      a: random(`${seed}-a-${i}`) * Math.PI * 2,
      r: 40 + random(`${seed}-r-${i}`) * 520,
      z: random(`${seed}-z-${i}`),
      c: random(`${seed}-c-${i}`),
    })),
    [seed],
  );
  const travel = useMemo(() => {
    let acc = 0;
    for (let f = 0; f <= frame; f++) acc += starSpeed(tl, f / fps) / fps;
    return acc;
  }, [frame, fps, tl]);
  const speed = starSpeed(tl, t);
  const warping = interpolate(t, [tl.warp.start - 0.1, tl.warp.start + 0.2, tl.warp.end - 0.1, tl.warp.end + 0.4], [0, 1, 1, 0], clamp);
  const cx = CENTER.x, cy = CENTER.y;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <defs>
        <clipPath id="sky"><rect x={0} y={0} width={1080} height={HORIZON + warping * 800} /></clipPath>
      </defs>
      <g clipPath="url(#sky)">
        {stars.map((s, i) => {
          const z = 1 - ((s.z + travel) % 1) * 0.97; // 1 far → 0.03 near
          const z2 = Math.min(1, z + speed * 0.35);
          const d1 = s.r / (z * 3.2), d2 = s.r / (z2 * 3.2);
          const x1 = cx + Math.cos(s.a) * d1, y1 = cy + Math.sin(s.a) * d1;
          const x2 = cx + Math.cos(s.a) * d2, y2 = cy + Math.sin(s.a) * d2;
          const col = s.c < 0.15 ? p.accent : s.c < 0.35 ? p.cyan : "#ffffff";
          const op = Math.min(1, (1 - z) * 1.6) * (0.5 + 0.5 * Math.sin(t * 3 + i));
          return speed > 0.08
            ? <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={col} strokeWidth={1.5 + (1 - z) * 2.5} opacity={Math.min(1, op + 0.4)} strokeLinecap="round" />
            : <circle key={i} cx={x1} cy={y1} r={0.8 + (1 - z) * 2.2} fill={col} opacity={op} />;
        })}
      </g>
    </svg>
  );
};

/** Neon rings rushing toward the camera, behind the language segments. */
export const Tunnel: React.FC<{ p: Palette; t: number; opacity: number }> = ({ p, t, opacity }) => {
  if (opacity <= 0) return null;
  const n = 9;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", opacity }}>
      {Array.from({ length: n }).map((_, i) => {
        const z = 1 - (((i / n) + t * 0.12) % 1);
        const r = 60 / Math.max(0.06, z);
        return <circle key={i} cx={CENTER.x} cy={CENTER.y} r={r} fill="none" stroke={i % 2 ? p.accent : p.cyan} strokeWidth={1 + (1 - z) * 5} opacity={Math.min(0.55, (1 - z) * 0.9)} />;
      })}
    </svg>
  );
};

/** Scanlines, grain, vignette and a short glitch at every segment change: the analog layer. */
export const Overlay: React.FC<{ tl: Timeline }> = ({ tl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const cut = tl.segments.slice(1).map((s) => s.start).concat([tl.warp.end]).find((c) => t >= c - 0.05 && t < c + 0.2);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={1080} height={1920} style={{ position: "absolute", opacity: 0.09, mixBlendMode: "overlay" }}>
        <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={frame % 37} /></filter>
        <rect width={1080} height={1920} filter="url(#grain)" />
      </svg>
      <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(180deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 1px, transparent 2px, transparent 4px)" }} />
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)" }} />
      {cut !== undefined && Array.from({ length: 6 }).map((_, i) => {
        const y = random(`g-${frame}-${i}`) * 1920;
        return <div key={i} style={{ position: "absolute", left: 0, right: 0, top: y, height: 6 + random(`h-${frame}-${i}`) * 40, background: i % 2 ? "rgba(98,242,255,0.18)" : "rgba(255,63,208,0.18)", transform: `translateX(${(random(`x-${frame}-${i}`) - 0.5) * 60}px)` }} />;
      })}
    </AbsoluteFill>
  );
};

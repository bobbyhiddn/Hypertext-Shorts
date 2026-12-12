import React from "react";
import type { Palette } from "../theme";

export type Cluster = { ch: string; d: string; marks: string[]; x: number; w: number };
export type Run = { text: string; size: number; width: number; height: number; baseline: number; rtl: boolean; clusters: Cluster[] };

/**
 * One letter (with its vowel points) drawn as a neon outline, then filled.
 * draw 0→1 traces the outline; fill 0→1 floods it; marks 0→1 drops the points in.
 */
export const Letter: React.FC<{
  run: Run; i: number; draw: number; fill: number; marks?: number; color: string; glow: string; scale?: number; stroke?: number;
}> = ({ run, i, draw, fill, marks = fill, color, glow, scale = 1, stroke = 3 }) => {
  const c = run.clusters[i];
  const pad = 40;
  const w = c.w + pad * 2, h = run.height + pad;
  return (
    <svg
      width={w * scale} height={h * scale} viewBox={`${c.x - pad} ${-pad / 2} ${w} ${h}`}
      style={{ display: "block", overflow: "visible", filter: `drop-shadow(0 0 ${6 * scale}px ${glow}) drop-shadow(0 0 ${22 * scale}px ${glow})` }}
    >
      <path d={c.d} fill={color} fillOpacity={fill} stroke={color} strokeWidth={stroke} pathLength={1}
        strokeDasharray="1 1" strokeDashoffset={1 - draw} strokeLinejoin="round" opacity={draw > 0 ? 1 : 0} />
      {c.marks.map((m, k) => (
        <path key={k} d={m} fill={color} opacity={marks} transform={`translate(0 ${(1 - marks) * -60})`} />
      ))}
    </svg>
  );
};

/** A whole word drawn in place, letter after letter in reading order. colorOf recolours single letters (a root, an ending). */
export const DrawnWord: React.FC<{
  run: Run; t: number; at: number; per?: number; color: string; glow: string; scale?: number; hide?: number[];
  colorOf?: (i: number) => string | undefined; lift?: (i: number) => number;
}> = ({ run, t, at, per = 0.22, color, glow, scale = 1, hide = [], colorOf, lift }) => (
  <div style={{ position: "relative", width: run.width * scale, height: run.height * scale }}>
    {run.clusters.map((c, i) => {
      if (hide.includes(i)) return null;
      const t0 = at + i * per;
      const draw = Math.max(0, Math.min(1, (t - t0) / 0.5));
      const fill = Math.max(0, Math.min(1, (t - t0 - 0.35) / 0.35));
      const col = colorOf?.(i) ?? color;
      return (
        <div key={i} style={{ position: "absolute", left: (c.x - 40) * scale, top: (-20 + (lift?.(i) ?? 0)) * scale }}>
          <Letter run={run} i={i} draw={draw} fill={fill} color={col} glow={colorOf?.(i) ?? glow} scale={scale} />
        </div>
      );
    })}
  </div>
);

export const glowText = (c: string, s = 1) => `0 0 ${6 * s}px ${c}, 0 0 ${18 * s}px ${c}, 0 0 ${40 * s}px ${c}`;
export type { Palette };

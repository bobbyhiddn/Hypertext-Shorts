import React from "react";
import { interpolate } from "remotion";
import { FONT } from "../fonts";
import { clamp } from "../lib";
import type { Palette } from "../theme";

export const glow = (c: string, s = 1) => `0 0 ${8 * s}px ${c}, 0 0 ${22 * s}px ${c}, 0 0 ${48 * s}px ${c}`;

/** Reveal a word with a wipe in its reading direction: right to left for Hebrew, left to right otherwise. */
export const Glyph: React.FC<{
  text: string; t: number; at: number; out?: number; size: number; color: string; glowColor: string;
  family: string; rtl?: boolean; y: number; weight?: number; dur?: number;
}> = ({ text, t, at, out, size, color, glowColor, family, rtl, y, weight = 600, dur = 0.8 }) => {
  const p = interpolate(t, [at, at + dur], [0, 100], clamp);
  const o = out === undefined ? 1 : interpolate(t, [out, out + 0.45], [1, 0], clamp);
  const blur = out === undefined ? 0 : interpolate(t, [out, out + 0.45], [0, 18], clamp);
  const scale = out === undefined ? 1 : interpolate(t, [out, out + 0.45], [1, 1.12], clamp);
  if (t < at || o <= 0) return null;
  const clip = rtl ? `inset(0 0 0 ${100 - p}%)` : `inset(0 ${100 - p}% 0 0)`;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", opacity: o, filter: `blur(${blur}px)`, transform: `scale(${scale})` }}>
      <span style={{ display: "inline-block", direction: rtl ? "rtl" : "ltr", fontFamily: family, fontSize: size, fontWeight: weight, color, textShadow: glow(glowColor, size / 160), clipPath: clip, padding: "0 30px", lineHeight: 1.35 }}>
        {text}
      </span>
    </div>
  );
};

export const Chip: React.FC<{ text: string; sub?: string; t: number; at: number; out?: number; y: number; p: Palette }> = ({ text, sub, t, at, out, y, p }) => {
  const o = Math.min(interpolate(t, [at, at + 0.35], [0, 1], clamp), out === undefined ? 1 : interpolate(t, [out - 0.3, out], [1, 0], clamp));
  const dy = interpolate(t, [at, at + 0.35], [20, 0], clamp);
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y + dy, textAlign: "center", opacity: o }}>
      <div style={{ display: "inline-block", padding: "14px 30px", border: `2px solid ${p.cyan}`, borderRadius: 999, background: "rgba(8,2,24,0.6)", boxShadow: `0 0 18px ${p.cyan}55` }}>
        <span style={{ fontFamily: FONT.mono, fontSize: 30, fontWeight: 700, letterSpacing: 3, color: p.cyan }}>{text}</span>
        {sub && <span style={{ fontFamily: FONT.serif, fontSize: 32, color: p.text, marginLeft: 18 }}>{sub}</span>}
      </div>
    </div>
  );
};

export const Translit: React.FC<{ text: string; t: number; at: number; out?: number; y: number; p: Palette }> = ({ text, t, at, out, y, p }) => {
  const o = Math.min(interpolate(t, [at, at + 0.4], [0, 1], clamp), out === undefined ? 1 : interpolate(t, [out, out + 0.3], [1, 0], clamp));
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", opacity: o, fontFamily: FONT.mono, fontSize: 40, letterSpacing: 6, color: p.dim, textTransform: "lowercase" }}>
      {text}
    </div>
  );
};

import React from "react";
import { FONT } from "../fonts";
import { glowText } from "../engine/Glyphs";
import type { Palette } from "../theme";
import type { Line } from "../types";

const k = (t: number, a: number, d: number) => Math.max(0, Math.min(1, (t - a) / d));
const WARN = "#ff5a6e";

/**
 * "Looks related, isn't." A reusable callout for false friends, which this series will meet often.
 * Spec: a line with false_friend: { looks_like, word, really, from }.
 * Beats: show (the look-alike appears, linked to the real part), snap (the link breaks), explain (where it really comes from).
 * It is drawn flat and centred; put it in the world with <Place>, or on screen as it is.
 */
export const FalseFriend: React.FC<{
  ff: NonNullable<Line["false_friend"]>; t: number; show: number; snap: number; explain: number; out: number; p: Palette;
}> = ({ ff, t, show, snap, explain, out, p }) => {
  const o = k(t, show, 0.35) * (1 - k(t, out, 0.4));
  if (o <= 0) return null;
  const s = k(t, snap, 0.25);
  const ex = k(t, explain, 0.4);
  const part = ff.looks_like.replace(/[^A-Za-z]/g, "").toUpperCase();
  const at = ff.word.toUpperCase().indexOf(part);
  const pre = at >= 0 ? ff.word.slice(0, at) : ff.word, mid = at >= 0 ? ff.word.slice(at, at + part.length) : "", post = at >= 0 ? ff.word.slice(at + part.length) : "";
  const col = s > 0 ? WARN : p.cyan;
  return (
    <div style={{ width: 900, textAlign: "center", opacity: o, transform: `scale(${0.9 + 0.1 * k(t, show, 0.35)})` }}>
      {/* the link from the real part above, which breaks */}
      <svg width={900} height={170} style={{ display: "block", overflow: "visible" }}>
        <line x1={450} y1={0} x2={450} y2={70 - 18 * s} stroke={col} strokeWidth={6} strokeDasharray="14 12" opacity={0.9} transform={`translate(${-14 * s} ${-10 * s}) rotate(${-8 * s} 450 0)`} />
        <line x1={450} y1={100 + 18 * s} x2={450} y2={170} stroke={col} strokeWidth={6} strokeDasharray="14 12" opacity={0.9} transform={`translate(${14 * s} ${10 * s}) rotate(${-8 * s} 450 170)`} />
        <g opacity={s} transform={`translate(450 85) scale(${0.6 + 0.4 * s})`}>
          <line x1={-26} y1={-26} x2={26} y2={26} stroke={WARN} strokeWidth={9} strokeLinecap="round" />
          <line x1={26} y1={-26} x2={-26} y2={26} stroke={WARN} strokeWidth={9} strokeLinecap="round" />
        </g>
      </svg>
      <div style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: 124, letterSpacing: 8, color: p.text, textShadow: glowText(p.grid, 1.2), lineHeight: 1.1 }}>
        {pre}
        <span style={{ color: s > 0 ? WARN : p.accent, textShadow: glowText(s > 0 ? WARN : p.accent, 1.2), textDecoration: s > 0.5 ? `line-through ${WARN} 6px` : "none" }}>{mid}</span>
        {post}
      </div>
      <div style={{ display: "inline-block", marginTop: 18, padding: "10px 28px", borderRadius: 999, border: `3px solid ${WARN}`, color: WARN, fontFamily: FONT.mono, fontWeight: 700, fontSize: 34, letterSpacing: 6, opacity: s, transform: `scale(${0.7 + 0.3 * s})`, background: "rgba(20,0,8,0.55)", boxShadow: `0 0 24px ${WARN}66` }}>
        FALSE FRIEND
      </div>
      <div style={{ marginTop: 26, opacity: ex, transform: `translateY(${(1 - ex) * 20}px)`, fontFamily: FONT.serif, fontSize: 46, color: p.text, lineHeight: 1.35 }}>
        <span style={{ fontFamily: FONT.mono, fontSize: 30, letterSpacing: 3, color: p.dim }}>REALLY FROM </span>
        <br />
        {ff.really}
        {ff.from && <><br /><span style={{ fontSize: 34, color: p.dim, fontStyle: "italic" }}>from {ff.from}</span></>}
      </div>
    </div>
  );
};

import React from "react";
import { interpolate } from "remotion";
import { FONT } from "../fonts";
import type { Palette } from "../theme";

/**
 * A source quoted on screen when the narration leans on it: the original language first, the key word
 * lit, then a public-domain English rendering and its credit. Screen space, top of frame, so it never
 * meets the captions or the plates in the lower band.
 *
 * spec: design.pullquotes: [{ from, until, ref, original: [..lines], key, english: [..lines], english_key, credit }]
 *   from / until: seconds, filled in by Short.tsx from line ids and word matches.
 */
export type PullQuoteSpec = {
  ref: string;
  original: string[];
  key: string;
  english: string[];
  english_key?: string;
  credit: string;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const lit = (s: string, key: string | undefined, color: string, glow: string) => {
  if (!key || !s.includes(key)) return s;
  const [a, ...rest] = s.split(key);
  return (<>{a}<span style={{ color, textShadow: `0 0 18px ${glow}, 0 0 4px ${glow}` }}>{key}</span>{rest.join(key)}</>);
};

export const PullQuote: React.FC<{ q: PullQuoteSpec; t: number; from: number; until: number; keyAt: number; p: Palette; top?: number }> = ({ q, t, from, until, keyAt, p, top = 425 }) => {
  if (t < from - 0.1 || t > until + 0.6) return null;
  const k = Math.min(interpolate(t, [from, from + 0.5], [0, 1], clamp), interpolate(t, [until, until + 0.5], [1, 0], clamp));
  const glow = interpolate(t, [keyAt - 0.1, keyAt + 0.4], [0, 1], clamp);
  const line = (i: number, base: number) => interpolate(t, [base + i * 0.25, base + i * 0.25 + 0.4], [0, 1], clamp);
  const engAt = from + 0.6 + q.original.length * 0.25;
  return (
    <div style={{ position: "absolute", top, left: 50, width: 980, opacity: k, transform: `translateY(${(1 - k) * 24}px)`,
      padding: "22px 30px 20px", borderRadius: 14, background: "rgba(8,6,20,0.78)", border: `2px solid ${p.accent}66`,
      boxShadow: `0 0 40px ${p.grid}44` }}>
      <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 24, letterSpacing: 4, color: p.cyan }}>{q.ref.toUpperCase()}</div>
      <div style={{ marginTop: 10, fontFamily: FONT.serif, fontSize: 35, lineHeight: 1.36, whiteSpace: "nowrap", color: p.text }}>
        {q.original.map((s, i) => (
          <div key={i} style={{ opacity: line(i, from + 0.2) }}>{lit(s, q.key, glow > 0 ? p.accent : p.text, `${p.accent}${glow > 0.5 ? "cc" : "55"}`)}</div>
        ))}
      </div>
      <div style={{ marginTop: 16, height: 2, width: "100%", background: `linear-gradient(90deg, ${p.grid}, transparent)` }} />
      <div style={{ marginTop: 10, fontFamily: FONT.serif, fontStyle: "italic", fontSize: 29, lineHeight: 1.4, whiteSpace: "nowrap", color: p.text, opacity: 0.92 }}>
        {q.english.map((s, i) => (
          <div key={i} style={{ opacity: line(i, engAt) }}>{lit(s, q.english_key, glow > 0 ? p.accent : p.text, `${p.accent}99`)}</div>
        ))}
      </div>
      <div style={{ marginTop: 12, fontFamily: FONT.mono, fontSize: 21, letterSpacing: 2, color: p.dim, opacity: line(0, engAt + 0.4) }}>{q.credit}</div>
    </div>
  );
};

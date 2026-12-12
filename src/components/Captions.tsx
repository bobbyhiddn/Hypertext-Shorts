import React from "react";
import { interpolate } from "remotion";
import { FONT } from "../fonts";
import { clamp } from "../lib";
import type { Palette } from "../theme";
import type { Timeline } from "../types";

/** Word-by-word captions for the narration; the spoken word lights up. The verse carries its own text. */
export const Captions: React.FC<{ tl: Timeline; t: number; p: Palette }> = ({ tl, t, p }) => {
  const line = tl.segments.flatMap((s) => s.lines).find((l) => t >= l.start - 0.08 && t <= l.end + 0.2 && l.cue !== "verse");
  if (!line) return null;
  const o = Math.min(interpolate(t, [line.start - 0.08, line.start + 0.08], [0, 1], clamp), interpolate(t, [line.end + 0.05, line.end + 0.2], [1, 0], clamp));
  // show at most ~9 words at once: the chunk that holds the current word
  const chunks: typeof line.words[] = [];
  for (const w of line.words) {
    const cur = chunks[chunks.length - 1];
    if (!cur || cur.length >= 7 || /[.:;?!]$/.test(cur[cur.length - 1].w)) chunks.push([w]);
    else cur.push(w);
  }
  const chunk = chunks.find((c) => t < c[c.length - 1].e + 0.05) ?? chunks[chunks.length - 1];
  // bottom-anchored: the box grows upward and always ends above the illustration band (BAND_TOP 1450)
  return (
    <div style={{ position: "absolute", bottom: 1920 - 1430, left: 70, right: 70, textAlign: "center", opacity: o }}>
      <div style={{ display: "inline-block", padding: "18px 26px", borderRadius: 18, background: "rgba(6,1,18,0.62)", backdropFilter: "blur(4px)" }}>
        {chunk.map((w, i) => {
          const active = t >= w.s - 0.02 && t <= w.e + 0.08;
          const said = t > w.e;
          return (
            <span key={i} style={{ display: "inline-block", marginRight: 14, fontFamily: FONT.serif, fontWeight: 600, fontSize: 50, lineHeight: 1.3, color: active ? p.cyan : said ? p.text : `${p.text}77`, transform: `scale(${active ? 1.08 : 1})`, textShadow: active ? `0 0 16px ${p.cyan}` : "none" }}>
              {w.w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/** Segment label: number and name, top left, slides in at each segment change. */
export const LowerThird: React.FC<{ tl: Timeline; t: number; p: Palette }> = ({ tl, t, p }) => {
  const i = tl.segments.findIndex((s) => t >= s.start && t < s.end);
  if (i <= 0) return null;
  const s = tl.segments[i];
  const k = Math.min(interpolate(t, [s.start, s.start + 0.4], [0, 1], clamp), interpolate(t, [s.end - 0.35, s.end], [1, 0], clamp));
  return (
    <div style={{ position: "absolute", top: 190, left: 70, opacity: k, transform: `translateX(${(1 - k) * -40}px)` }}>
      <div style={{ fontFamily: FONT.mono, fontSize: 26, fontWeight: 700, letterSpacing: 4, color: p.cyan }}>
        {String(i).padStart(2, "0")} / {tl.segments.length - 1}
      </div>
      <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 36, letterSpacing: 3, color: p.text, marginTop: 4 }}>{s.label.toUpperCase()}</div>
      <div style={{ height: 4, width: 120 + 220 * k, background: `linear-gradient(90deg, ${p.grid}, ${p.cyan})`, marginTop: 10, boxShadow: `0 0 12px ${p.grid}` }} />
    </div>
  );
};

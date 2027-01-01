import React from "react";
import { interpolate } from "remotion";
import { FONT } from "../fonts";
import { clamp } from "../lib";
import type { Timeline } from "../types";

/**
 * Captions for the neon worlds: no box, the spoken word lit gold. They sit between y 1300 and 1500, under
 * the illustrations (which end above 1250) and clear of the title and buttons YouTube lays over a Short.
 */
export const NeonCaptions: React.FC<{ tl: Timeline; t: number; hot?: RegExp }> = ({ tl, t, hot }) => {
  const l = tl.segments.flatMap((s) => s.lines).find((x) => t >= x.start - 0.08 && t <= x.end + 0.25 && !x.quote);
  if (!l) return null;
  const chunks: typeof l.words[] = [];
  for (const w of l.words) { const cur = chunks[chunks.length - 1]; if (!cur || cur.length >= 8 || w.w === l.caption_break || /[.:;?!]$/.test(cur[cur.length - 1].w)) chunks.push([w]); else cur.push(w); }
  // one or two words left over at the end of a sentence read better with the words before them
  for (let i = 1; i < chunks.length; i++) if (chunks[i].length <= 2 && !/[.?!]$/.test(chunks[i - 1][chunks[i - 1].length - 1].w)) { chunks[i - 1].push(...chunks[i]); chunks.splice(i--, 1); }
  const i = Math.max(0, chunks.findIndex((c, k) => t < (chunks[k + 1]?.[0].s ?? Infinity) - 0.06)), c = chunks[i];
  const o = Math.min(interpolate(t, [c[0].s - 0.1, c[0].s + 0.06], [0, 1], clamp), interpolate(t, [l.end + 0.08, l.end + 0.25], [1, 0], clamp));
  return (
    <div style={{ position: "absolute", top: 1300, height: 200, left: 80, right: 130, display: "flex", justifyContent: "center", alignItems: "center", opacity: o }}>
      <div style={{ textAlign: "center", textWrap: "balance" } as React.CSSProperties}>
      {c.map((w, k) => {
        const on = t >= w.s - 0.03, now = on && t <= w.e + 0.1, gold = hot?.test(w.w.toLowerCase().replace(/[^\p{L}]/gu, ""));
        return (
          <span key={k} style={{
            display: "inline-block", margin: "0 9px", fontFamily: FONT.serif, fontWeight: 600, fontSize: 60, lineHeight: 1.32, color: now || gold ? "#ffd66e" : "#fffaff", opacity: on ? 1 : 0.32,
            transform: `translateY(${on ? 0 : 6}px)`, textShadow: `0 0 10px rgba(8,0,28,1), 0 2px 18px rgba(8,0,28,1), 0 0 34px rgba(8,0,28,.95)${now ? ", 0 0 22px rgba(255,190,80,.55)" : ""}`,
          }}>{w.w}</span>
        );
      })}
      </div>
    </div>
  );
};

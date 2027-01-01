import React from "react";
import { interpolate } from "remotion";
import { FONT } from "../fonts";
import { clamp } from "../lib";
import type { Palette } from "../theme";
import type { Timeline } from "../types";
import { line } from "./storyboard";

/** The last beat: the game's name and where to find it, over the Tower. */
export const EndCard: React.FC<{ tl: Timeline; t: number; p: Palette }> = ({ tl, t, p }) => {
  const a = line(tl, "gm2").start;
  const o = interpolate(t, [a, a + 0.5], [0, 1], clamp);
  if (o <= 0) return null;
  const name = tl.game.name.toUpperCase();
  const [head, ...rest] = name.split(":");
  // the chip repeats the voice: whatever follows the last comma of the closing line
  const where = line(tl, "gm2").text.split(",").pop()!.replace(/[.\s]+$/, "").trim().toUpperCase();
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 210, textAlign: "center", opacity: o, transform: `translateY(${(1 - o) * -30}px)` }}>
      <div style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: 92, letterSpacing: 10, color: p.text, textShadow: `0 0 12px ${p.grid}, 0 0 40px ${p.grid}` }}>{head}</div>
      {rest.length > 0 && <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 64, letterSpacing: 16, color: p.accent, textShadow: `0 0 14px ${p.accent}` }}>{rest.join(":").trim()}</div>}
      <div style={{ display: "inline-block", marginTop: 26, padding: "12px 30px", borderRadius: 999, border: `2px solid ${p.cyan}`, fontFamily: FONT.mono, fontWeight: 700, fontSize: 30, letterSpacing: 4, color: p.cyan, background: "rgba(6,1,20,0.6)", opacity: interpolate(t, [a + 0.6, a + 1.0], [0, 1], clamp) }}>
        {where}
      </div>
    </div>
  );
};

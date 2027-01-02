/**
 * The title card: "We've read the text. Now let's jump into the hypertext."
 *
 * Every episode uses it. No card: the HYPERTEXT wordmark and the aleph-omega emblem stand alone in
 * hyperspace. On "now" the emblem lights up cyan and sends out rings. On the spoken word
 * "hypertext" the gold wordmark lifts up out of the emblem with an RGB glitch, lands above it,
 * and a light sweeps across it while the camera holds (formats timing `title_hold`). At the warp
 * the wordmark parts like doors, its gold breaks into pixel blocks, and the camera dives through
 * the emblem into the hypertext.
 *
 * The wordmark is keyed out of the fetched Towerfall card back at build time (scripts/build.ts,
 * card.back_marks) and the emblem is the clean mark in brand/ (npm run card); neither enters this repo. With no wordmark, the drawn title stands in.
 */
import React from "react";
import { Img, random, staticFile } from "remotion";
import { glowText } from "../engine/Glyphs";
import { Place } from "../engine/Stage";
import { FONT } from "../fonts";
import type { Ctx } from "./Stations";
import { AT, at } from "./storyboard";

const k = (t: number, a: number, d = 0.35) => Math.max(0, Math.min(1, (t - a) / d));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

// sizes in world units; the wordmark crop is 0.62 x 0.065 of the 848 x 1264 card back (scripts/build.ts)
const WM_W = 600, WM_H = WM_W * (0.065 / 0.62) * (1264 / 848);
const EM_W = 640, EM_H = EM_W * 0.96;
/** Where the emblem floats, and where the wordmark comes to rest above it. */
export const TITLE_EMBLEM = { y: -360, z: -700 };
export const TITLE_WORD = { y: -770, z: 0, scale: 1.75 };

/** A solid colour cut to the shape of an image (its alpha): for glow copies and the light sweep. */
const Masked: React.FC<{ src: string; w: number; h: number; style?: React.CSSProperties }> = ({ src, w, h, style }) => (
  <div style={{
    position: "absolute", left: 0, top: 0, width: w, height: h,
    WebkitMaskImage: `url(${src})`, maskImage: `url(${src})`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%",
    ...style,
  }} />
);

export const TitleCard: React.FC<Ctx> = (ctx) => {
  const { tl, t, p } = ctx;
  const c = tl.card;
  if (!c.wordmark_src) return <DrawnTitle {...ctx} />;
  const now = at(tl, "intro", /now/), word = at(tl, "intro", /hypertext/) - 0.1;
  const w0 = tl.warp.start, w1 = tl.warp.end;
  if (t < now - 0.2 || t > w1 + 0.2) return null;
  const bob = Math.sin(t * 1.3) * 10;

  // the emblem lights up on "now", pulses, and the camera dives through it at the warp
  const em = easeOut(k(t, now + 0.05, 0.6));
  const dive = easeInOut(k(t, w0 + 0.1, w1 - w0));
  const pulse = 0.5 + 0.5 * Math.sin((t - now) * 5);
  const emO = em * (1 - k(t, w1 - 0.25, 0.25));
  // the wordmark lifts up out of the emblem on "hypertext"
  const lift = easeInOut(k(t, word, 0.9));
  const wy = TITLE_EMBLEM.y + (TITLE_WORD.y - TITLE_EMBLEM.y) * lift;
  const wz = TITLE_EMBLEM.z + 20 + (TITLE_WORD.z - TITLE_EMBLEM.z - 20) * lift;
  const ws = 0.55 + (TITLE_WORD.scale - 0.55) * lift;
  const wmIn = k(t, word, 0.25);
  // at the warp the two halves part like doors
  const part = easeInOut(k(t, w0 - 0.05, 0.55));
  const wmO = wmIn * (1 - k(t, w0 + 0.35, 0.25));
  // a light sweeps across once it has landed, then a softer second pass
  const sweep = (a: number, d: number) => -0.4 + 1.8 * k(t, a, d);
  const s1 = sweep(word + 0.75, 0.7), s2 = sweep(word + 1.5, 0.8);
  // an RGB glitch for a few frames as it tears free
  const jit = t > word && t < word + 0.35 ? (random(`tc${Math.round(t * 30)}`) - 0.5) * 26 : 0;

  const src = staticFile(c.wordmark_src);
  const cut = (side: 0 | 1) => (side === 0 ? "inset(0 50% 0 0)" : "inset(0 0 0 50%)");
  const door = (side: 0 | 1): React.CSSProperties => ({
    position: "absolute", left: 0, top: 0, width: WM_W, height: WM_H,
    transform: `translateX(${(side === 0 ? -1 : 1) * part * WM_W * 0.75}px) rotateY(${(side === 0 ? 1 : -1) * part * 40}deg)`,
  });
  // The glow: blurred gold copies cut to the letters (a CSS drop-shadow here draws a box in the 3D layer). Nothing may clip
  // it after the blur, or it ends in a straight edge, so each door's letters are cut first and blurred second.
  const glow = (key: string, style: React.CSSProperties, clip?: string) => (
    <div key={key} style={style}>
      {([[16, 0.6, p.accent], [4, 0.55, "#ffe6a0"]] as const).map(([px, o, color]) => (
        <div key={px} style={{ position: "absolute", left: 0, top: 0, width: WM_W, height: WM_H, opacity: o * lift, filter: `blur(${px}px)` }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: WM_W, height: WM_H, clipPath: clip }}>
            <Masked src={src} w={WM_W} h={WM_H} style={{ background: color }} />
          </div>
        </div>
      ))}
    </div>
  );
  const half = (side: 0 | 1) => (
    <div key={side} style={{ ...door(side), clipPath: cut(side) }}>
      <Masked src={src} w={WM_W} h={WM_H} style={{ background: p.cyan, opacity: jit ? 0.7 : 0, transform: `translateX(${jit}px)`, mixBlendMode: "screen" }} />
      <Masked src={src} w={WM_W} h={WM_H} style={{ background: p.grid, opacity: jit ? 0.7 : 0, transform: `translateX(${-jit}px)`, mixBlendMode: "screen" }} />
      <Img src={src} style={{ position: "absolute", left: 0, top: 0, width: WM_W, height: WM_H }} />
      {[s1, s2].map((s, i) => s > -0.4 && s < 1.4 && (
        <Masked key={i} src={src} w={WM_W} h={WM_H} style={{
          background: `linear-gradient(105deg, transparent ${(s - 0.12) * 100}%, rgba(255,250,225,${i ? 0.55 : 0.95}) ${s * 100}%, transparent ${(s + 0.12) * 100}%)`,
          mixBlendMode: "screen",
        }} />
      ))}
    </div>
  );

  return (
    <>
      {/* rings of cyan light go out from the emblem */}
      {emO > 0 && [0, 1, 2].map((i) => {
        const ph = ((t - now) * 0.55 + i / 3) % 1;
        if (t < now + i * 0.6) return null;
        return (
          <Place key={`ring${i}`} x={0} y={TITLE_EMBLEM.y + bob} z={TITLE_EMBLEM.z - 30} opacity={emO * (1 - ph) * 0.8}>
            <div style={{ width: EM_W * (0.9 + ph * 1.6), height: EM_W * (0.9 + ph * 1.6), borderRadius: 9999, border: `3px solid ${p.cyan}`, boxShadow: `0 0 24px ${p.cyan}, inset 0 0 24px ${p.cyan}88` }} />
          </Place>
        );
      })}
      {/* the emblem */}
      {c.emblem_src && emO > 0 && (
        <Place x={0} y={TITLE_EMBLEM.y + bob} z={TITLE_EMBLEM.z + 900 * dive} opacity={emO}>
          <div style={{ position: "relative", width: EM_W, height: EM_H, transform: `scale(${0.7 + 0.3 * em + 0.08 * pulse * lift})` }}>
            <div style={{ position: "absolute", inset: -EM_W * 0.6, borderRadius: 9999, background: `radial-gradient(circle, ${p.cyan}${Math.round(50 + 70 * pulse).toString(16)} 0%, ${p.grid}22 40%, transparent 65%)` }} />
            <Img src={staticFile(c.emblem_src)} style={{ position: "absolute", left: 0, top: 0, width: EM_W, height: EM_H, filter: `drop-shadow(0 0 10px ${p.cyan}) drop-shadow(0 0 30px ${p.cyan}88)` }} />
          </div>
        </Place>
      )}
      {/* HYPERTEXT, lifted out of the emblem */}
      {wmO > 0 && (
        <Place x={0} y={wy + bob * (1 - lift)} z={wz} opacity={wmO}>
          {/* scale inside Place: Place scales before its -50% centring, which would pull a scaled title off centre */}
          <div style={{ position: "relative", width: WM_W, height: WM_H, transform: `scale(${ws})` }}>{part > 0 ? [glow("g0", door(0), cut(0)), glow("g1", door(1), cut(1))] : glow("g", { position: "absolute", left: 0, top: 0, width: WM_W, height: WM_H })}{half(0)}{half(1)}</div>
        </Place>
      )}
      {/* the gold breaks into pixel blocks as the doors part */}
      {part > 0 && part < 1 && Array.from({ length: 46 }).map((_, i) => {
        const r = (n: number) => random(`px${i}-${n}`);
        const side = r(0) < 0.5 ? -1 : 1;
        const sx = (r(1) - 0.5) * WM_W * TITLE_WORD.scale * 0.9, sy = TITLE_WORD.y + (r(2) - 0.5) * WM_H * TITLE_WORD.scale;
        const d = part * (300 + r(3) * 900);
        const sz = 10 + r(4) * 26;
        return (
          <Place key={`px${i}`} x={sx + side * d} y={sy + (r(5) - 0.5) * d * 0.6} z={TITLE_WORD.z + (r(6) - 0.3) * 500 * part} opacity={(1 - part) * 0.95}>
            <div style={{ width: sz, height: sz, background: r(7) < 0.75 ? "#e9c46a" : p.cyan, boxShadow: `0 0 12px ${p.accent}` }} />
          </Place>
        );
      })}
    </>
  );
};


/** The stand-in when the card back hasn't been fetched (npm run card): HYPERTEXT drawn in type. */
const DrawnTitle: React.FC<Ctx> = ({ tl, t, p }) => {
  const a = at(tl, "intro", /hypertext/) - 0.25;
  const o = k(t, a, 0.2) * (1 - k(t, tl.warp.end - 0.2, 0.3));
  if (o <= 0) return null;
  const jit = t < a + 0.35 ? (random(`ht${Math.round(t * 30)}`) - 0.5) * 30 : 0;
  return (
    <Place x={AT.title.x} y={AT.title.y} z={AT.title.z} opacity={o}>
      <div style={{ position: "relative", fontFamily: FONT.display, fontWeight: 900, fontSize: 150, letterSpacing: 14, whiteSpace: "nowrap" }}>
        <span style={{ position: "absolute", left: jit, color: p.cyan, opacity: 0.7, mixBlendMode: "screen" }}>HYPERTEXT</span>
        <span style={{ position: "absolute", left: -jit, color: p.grid, opacity: 0.7, mixBlendMode: "screen" }}>HYPERTEXT</span>
        <span style={{ position: "relative", color: p.text, textShadow: glowText(p.grid, 1.4) }}>HYPERTEXT</span>
      </div>
    </Place>
  );
};

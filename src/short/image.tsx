/**
 * Episode 003, Image: its world. The cold open, title card, plates, captions, chips, pull quotes and
 * end card are shared (Short.tsx); this file is what stands along the path after the jump, the camera
 * move that visits it, the gates, the picture's sound cues and the sky. Every time comes from the
 * narrator's words, so a new take re-times everything. docs/storyboard-003-image.md is the prose.
 *
 * Motif: light and its marks. A source of light no one sees, the images it casts (statue, seal,
 * shadow), and a camera that keeps moving toward the source, which shows itself on gr7.
 *
 * at() matches the words as the script spells them (tselem, eikon, eidolon, aoratos, horao, charakter).
 * Footnotes are drawn here, under the station they belong to (design.footnotes, by line).
 */
import React from "react";
import { interpolate, random } from "remotion";
import { CardFace } from "../components/CardFace";
import { FalseFriend } from "../components/FalseFriend";
import { type Gate } from "../engine/Backdrop";
import { P, resolveKeys, type Key } from "../engine/camera";
import { DrawnWord, glowText, type Run } from "../engine/Glyphs";
import { Place } from "../engine/Stage";
import { FONT } from "../fonts";
import { clamp } from "../lib";
import type { Palette } from "../theme";
import type { Timeline } from "../types";
import { CardBack, easeOut, k, mono, pop, win, type Ctx } from "./Stations";
import { aim, at, AT, end, line } from "./storyboard";

const WARN = "#ff5a6e";
const PANEL = "rgba(6,8,30,0.74)";

// ---- where things are (x, y, z); the cold open and title card use the shared AT.verse / AT.title
export const C = {
  word: { x: 0, y: -330, z: -8000 },
  tselem: { x: 0, y: -330, z: -15000 },
  shadow: { x: 0, y: -330, z: -18500 },
  gold: { x: 0, y: -330, z: -22000 },
  ot: { x: -520, y: -330, z: -26000 },
  lxx: { x: 560, y: -330, z: -28200 },
  idol: { x: 0, y: -330, z: -31500 },
  tiers: { x: 0, y: -330, z: -34500 },
  unseen: { x: 0, y: -330, z: -38000 },
  seal: { x: 0, y: -330, z: -41500 },
  skia: { x: 0, y: -330, z: -45000 },
  icons: { x: 0, y: -330, z: -49000 },
  panel: { x: 0, y: -330, z: -52000 },
  frame: { x: 0, y: -330, z: -55000 },
  tower: { x: 0, y: -100, z: -59000 },
};
type V = { x: number; y: number; z: number };

const T = (tl: Timeline, id: string, re?: RegExp, n = 0) => at(tl, id, re, n);
const S = (tl: Timeline, id: string) => line(tl, id).start;
const E = (tl: Timeline, id: string) => end(tl, id);
const footnote = (tl: Timeline, id: string): string | undefined => (tl.design.footnotes ?? []).find((f: { line: string }) => f.line === id)?.text;

/** A drawn word with its transliteration and gloss under it. */
const Drawn: React.FC<{ run?: Run; t: number; at: number; p: Palette; scale?: number; per?: number; translit?: string; gloss?: string; glossAt?: number; glow?: string }> = ({ run, t, at: a, p, scale = 0.7, per = 0.13, translit, gloss, glossAt, glow }) => {
  if (!run) return null;
  return (
    <div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
      <DrawnWord run={run} t={t} at={a} per={per} color={p.text} glow={glow ?? p.grid} scale={scale} />
      {translit && <div style={{ ...mono(36, p.dim), marginTop: 6, opacity: k(t, a + 0.5), whiteSpace: "nowrap" }}>{translit}</div>}
      {gloss && <div style={{ ...mono(32, p.cyan), marginTop: 6, opacity: k(t, glossAt ?? a + 0.8), whiteSpace: "nowrap" }}>{gloss}</div>}
    </div>
  );
};

/** A page of text with some words lit. */
const Tablet: React.FC<{ lang: string; refText: string; text: string; keys: string[]; rtl?: boolean; p: Palette; hot: number; gloss?: string; glossO?: number; note?: string; width?: number }> = ({ lang, refText, text, keys, rtl, p, hot, gloss, glossO = 1, note, width = 860 }) => {
  const parts = text.split(" ");
  return (
    <div style={{ width, padding: "30px 38px 28px", borderRadius: 26, background: PANEL, border: `2px solid ${p.cyan}88`, boxShadow: `0 0 40px ${p.grid}44, inset 0 0 60px ${p.grid}22`, textAlign: "center" }}>
      <div style={{ ...mono(26, p.cyan) }}>{lang.toUpperCase()}</div>
      <div style={{ ...mono(24, p.dim), marginTop: 4 }}>{refText.toUpperCase()}</div>
      <div style={{ direction: rtl ? "rtl" : "ltr", fontFamily: rtl ? FONT.hebrew : FONT.serif, fontSize: rtl ? 64 : 54, lineHeight: 1.45, color: p.text, marginTop: 16 }}>
        {parts.map((w, i) => {
          const lit = keys.includes(w);
          return <span key={i} style={lit ? { color: p.accent, textShadow: glowText(p.accent, 0.4 + hot), fontWeight: 600 } : {}}>{w}{i < parts.length - 1 ? " " : ""}</span>;
        })}
      </div>
      {gloss && <div style={{ fontFamily: FONT.serif, fontStyle: "italic", fontSize: 36, color: p.text, marginTop: 10, opacity: glossO }}>{gloss}</div>}
      {note && <div style={{ ...mono(22, p.dim), marginTop: 12 }}>{note.toUpperCase()}</div>}
    </div>
  );
};

/** Big display words. */
const Big: React.FC<{ children: React.ReactNode; p: Palette; size?: number; color?: string; glow?: string }> = ({ children, p, size = 110, color, glow }) => (
  <div style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: size, letterSpacing: size * 0.08, color: color ?? p.text, textShadow: glowText(glow ?? p.cyan, 1), whiteSpace: "nowrap", textAlign: "center" }}>{children}</div>
);

const Crossed: React.FC<{ children: React.ReactNode; t: number; at: number; p: Palette; size?: number }> = ({ children, t, at: a, p, size = 80 }) => (
  <div style={{ display: "inline-block", position: "relative", fontFamily: FONT.display, fontWeight: 700, fontSize: size, letterSpacing: size * 0.1, color: p.text, whiteSpace: "nowrap", opacity: 1 - 0.45 * k(t, a + 0.3, 0.3) }}>
    {children}
    <div style={{ position: "absolute", left: -12, top: "52%", height: 8, width: `${106 * k(t, a, 0.3)}%`, background: WARN, boxShadow: `0 0 14px ${WARN}` }} />
  </div>
);

/** A footnote: small, dim, under its station. */
const Foot: React.FC<{ text?: string; o: number; p: Palette; width?: number }> = ({ text, o, p, width = 900 }) =>
  !text || o <= 0 ? null : (
    <div style={{ width, ...mono(21, p.dim), letterSpacing: 2.5, lineHeight: 1.45, textAlign: "center", opacity: o }}>
      <span style={{ color: p.accent }}>† </span>{text}
    </div>
  );

/** An empty gold frame: the image of something no one has seen. `fill` lights it from inside. */
const Frame: React.FC<{ w: number; h: number; p: Palette; draw: number; fill?: number; mark?: string; markO?: number; label?: string; labelO?: number }> = ({ w, h, p, draw, fill = 0, mark, markO = 1, label, labelO = 1 }) => (
  <div style={{ textAlign: "center" }}>
    <div style={{ position: "relative", width: w, height: h, margin: "0 auto" }}>
      <div style={{ position: "absolute", inset: 30, borderRadius: 6, background: `radial-gradient(ellipse at 50% 45%, #ffffff ${8 * fill}%, ${p.accent} ${30 * fill}%, ${p.accent}00 ${20 + 70 * fill}%)`, opacity: fill, boxShadow: fill > 0 ? `0 0 ${80 * fill}px ${p.accent}` : undefined }} />
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", inset: 0, overflow: "visible", filter: `drop-shadow(0 0 12px ${p.accent})` }}>
        <rect x={6} y={6} width={w - 12} height={h - 12} rx={8} fill="none" stroke={p.accent} strokeWidth={10} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
        <rect x={26} y={26} width={w - 52} height={h - 52} rx={5} fill="none" stroke={p.accent} strokeOpacity={0.6} strokeWidth={4} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
      </svg>
      {mark && <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT.display, fontWeight: 900, fontSize: h * 0.45, color: p.dim, opacity: markO * (1 - fill), textShadow: glowText(p.cyan, 0.5) }}>{mark}</div>}
    </div>
    {label && <div style={{ ...mono(30, fill > 0.5 ? p.accent : p.cyan), marginTop: 14, opacity: labelO, whiteSpace: "nowrap" }}>{label}</div>}
  </div>
);

/**
 * A figure drawn in light: a king's statue, a walker, one of a crowd. Feet at (x, y), `h` tall.
 * bow bends it at the hips (0 upright, 1 face down); walk swings the legs; raise lifts the right arm.
 */
const Person: React.FC<{ x: number; y: number; h: number; color: string; bow?: number; walk?: number; raise?: number; width?: number; fill?: string }> = ({ x, y, h, color, bow = 0, walk, raise = 0, width = 6, fill }) => {
  const hip = -0.48 * h, sw = walk === undefined ? 0 : Math.sin(walk) * 0.14 * h;
  const arm = (side: number) => side > 0 && raise > 0
    ? `M 0 ${-0.8 * h} L ${0.16 * h} ${-0.8 * h - 0.28 * h * raise}`
    : `M 0 ${-0.8 * h} L ${side * 0.14 * h + (walk === undefined ? 0 : -side * sw * 0.6)} ${-0.52 * h}`;
  return (
    <g transform={`translate(${x} ${y})`} stroke={color} strokeWidth={width} strokeLinecap="round" fill="none">
      <path d={`M ${-0.1 * h + sw} 0 L 0 ${hip} L ${0.1 * h - sw} 0`} />
      <g transform={`rotate(${bow * 78} 0 ${hip})`}>
        <path d={`M 0 ${hip} L 0 ${-0.82 * h}`} />
        <path d={arm(-1)} />
        <path d={arm(1)} />
        <circle cx={0} cy={-0.92 * h} r={0.075 * h} fill={fill ?? "none"} />
      </g>
    </g>
  );
};

// =============================================================== English: IMAGE, and the empty frame
const WordStation: React.FC<Ctx> = ({ tl, t, p }) => {
  const w = C.word, d = tl.design;
  if (t < tl.warp.start || t > S(tl, "he1") + 0.5) return null;
  const en1 = S(tl, "en1"), en2 = S(tl, "en2"), imago = T(tl, "en2", /^imago/), root = T(tl, "en2", /^root/), imitate = T(tl, "en2", /^imitate/), imagine = T(tl, "en2", /^imagine/);
  const en3 = S(tl, "en3"), en4 = S(tl, "en4"), idol = T(tl, "en3", /^idol$/), copies = T(tl, "en4", /^copies/), seen = T(tl, "en4", /^seen/), first = T(tl, "en4", /^first/);
  const out = S(tl, "he1") - 0.5;
  const ety: { part: string; gloss: string }[] = d.etymology ?? [];
  const fam: { word: string; gloss: string }[] = d.copy_family ?? [];
  const up = k(t, en2 - 0.2, 0.5);
  const mainO = k(t, tl.warp.end - 0.2, 0.4) * (1 - k(t, en3 - 0.3, 0.3));
  const frameO = win(t, en1 + 0.2, en2 - 0.1, 0.4, 0.4);
  const ff0 = line(tl, "en3").false_friend;
  // "idle" sounds like "idol": the whole word is the look-alike, and IDOL waits above the broken link
  const ff = ff0 ? { ...ff0, looks_like: ff0.word, from: undefined } : undefined;
  return (
    <>
      <Place x={w.x} y={w.y - 260 - 170 * up} z={w.z} opacity={mainO}>
        <Big p={p} size={180 - 50 * up} glow={p.accent}>IMAGE</Big>
      </Place>
      {/* en1: an empty frame, nothing in it */}
      <Place x={w.x} y={w.y + 80} z={w.z + 40} opacity={frameO}>
        <Frame w={420} h={520} p={p} draw={easeOut(k(t, en1 + 0.2, 1.2))} mark="?" markO={k(t, T(tl, "en1", /invisible/), 0.4)} />
      </Place>
      {/* en2: Latin imago and imitari, side by side */}
      {ety.map((e, i) => {
        const a = i === 0 ? imago : root;
        return (
          <Place key={i} x={w.x + (i ? 250 : -250)} y={w.y - 210} z={w.z + 40} opacity={win(t, a - 0.15, en3 - 0.1, 0.3, 0.4)}>
            <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
              <span style={{ fontFamily: FONT.serif, fontStyle: "italic", fontSize: 72, color: i ? p.cyan : p.accent }}>{e.part}</span>
              <div style={{ ...mono(22, p.dim), marginTop: 2 }}>{e.gloss.toUpperCase()}</div>
            </div>
          </Place>
        );
      })}
      {/* IM·ITATE and IMAG·INE, the shared part lit */}
      {fam.map((f, i) => {
        const a = i === 0 ? imitate : imagine, o = win(t, a - 0.1, en3 - 0.1, 0.3, 0.4);
        if (o <= 0) return null;
        const [lit, rest] = f.word.split("·");
        return (
          <Place key={f.word} x={w.x + (i ? 70 : -70)} y={w.y + 60 + i * 210} z={w.z + 60} opacity={o} scale={pop(t, a)}>
            <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
              <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 92, letterSpacing: 6, color: p.text, textShadow: glowText(p.cyan, 0.8) }}>
                <span style={{ color: p.accent, textShadow: glowText(p.accent, 1) }}>{lit}</span>{rest}
              </div>
              <div style={{ ...mono(26, p.cyan), marginTop: 2, opacity: k(t, a + 0.4) }}>{f.gloss.toUpperCase()}</div>
            </div>
          </Place>
        );
      })}
      {/* en3: IDOL, Greek, waits above; IDLE is the false friend under the broken link */}
      <Place x={w.x} y={w.y - 330} z={w.z + 100} opacity={win(t, en3 - 0.1, en4 - 0.1, 0.3, 0.4)}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ ...mono(30, p.cyan), marginBottom: 6, opacity: k(t, idol - 0.2, 0.3) }}>GREEK · WE’LL MEET IT THERE</div>
          <Big p={p} size={110} color={p.cyan} glow={p.cyan}>IDOL</Big>
        </div>
      </Place>
      {ff && (
        <Place x={w.x} y={w.y + 60} z={w.z + 100}>
          <FalseFriend ff={ff} t={t} p={p} show={en3 - 0.1} snap={T(tl, "en3", /^false/)} explain={T(tl, "en3", /^old/)} out={en4 + 0.1} />
        </Place>
      )}
      {/* en4, the turn: what an English image copies, against what Genesis says */}
      <Place x={w.x} y={w.y - 160} z={w.z + 60} opacity={win(t, copies - 0.3, out, 0.3, 0.3)}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ ...mono(30, p.dim) }}>AN ENGLISH IMAGE</div>
          <Big p={p} size={76}>COPIES WHAT YOU SEE</Big>
          <div style={{ height: 54 }} />
          <div style={{ ...mono(30, p.dim), opacity: k(t, first - 0.2) }}>GENESIS 1:27</div>
          <div style={{ opacity: k(t, seen - 0.15, 0.25), transform: `scale(${pop(t, seen - 0.15) || 0.001})` }}><Big p={p} size={76} color={p.accent} glow={p.accent}>AN IMAGE OF THE UNSEEN</Big></div>
        </div>
      </Place>
    </>
  );
};

// =============================================================== Hebrew 1–2: tselem, the king's statue, and the image that walks
const TselemStation: React.FC<Ctx> = ({ tl, t, p, g }) => {
  const ts = C.tselem, s = S(tl, "he1"), e = E(tl, "he2");
  if (t < s - 1 || t > e + 1) return null;
  const word = T(tl, "he1", /^tselem/), statue = T(tl, "he1", /^statue/), king = T(tl, "he1", /^king/), land = T(tl, "he1", /^land/);
  const he2 = S(tl, "he2"), letUs = T(tl, "he2", /^let/), dom = T(tl, "he2", /^dominion/), god = T(tl, "he2", /^god/), earth = T(tl, "he2", /^earth/), walks = T(tl, "he2", /^walks/);
  const he = tl.design.hebrew_words?.[0];
  const o = win(t, s - 0.3, e + 0.4, 0.3, 0.4);
  const wordO = o * k(t, word - 0.3, 0.3) * (1 - k(t, he2 - 0.2, 0.4));
  // the statue: up on "king", the pedestal falls away on "God set his image", then it walks
  const rise = easeOut(k(t, king - 0.2, 0.8));
  const free = easeOut(k(t, god - 0.1, 0.8));
  const stride = Math.max(0, t - earth);
  const sx = -120 * free + Math.min(stride, 4) * 70;
  return (
    <>
      <Place x={ts.x} y={ts.y - 420} z={ts.z} opacity={wordO}>
        <Drawn run={g.tselem} t={t} at={word - 0.25} p={p} scale={0.62} per={0.14} glow={p.accent}
          translit={`${(he?.translit ?? "tselem").toUpperCase()} · ${(he?.ref ?? "").toUpperCase()}`} gloss={(he?.gloss ?? "").toUpperCase()} glossAt={statue} />
      </Place>
      <Place x={ts.x} y={ts.y - 450} z={ts.z + 20} opacity={o * k(t, letUs - 0.2, 0.3)}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ ...mono(28, p.cyan) }}>THE VERSE BEFORE OURS · GENESIS 1:26</div>
          <div style={{ fontFamily: FONT.serif, fontSize: 50, color: p.text, marginTop: 8 }}>let us make man in our <span style={{ color: p.accent, fontStyle: "italic" }}>image</span></div>
          <div style={{ marginTop: 18, opacity: k(t, dom - 0.15, 0.25), transform: `scale(${pop(t, dom - 0.15) || 0.001})` }}><Big p={p} size={70} color={p.accent} glow={p.accent}>LET THEM HAVE DOMINION</Big></div>
        </div>
      </Place>
      {/* the king's statue on its plinth, over the land it claims; then a man, walking */}
      <Place x={ts.x} y={ts.y - 40} z={ts.z + 60} opacity={o * k(t, king - 0.3, 0.4)}>
        <svg width={900} height={520} viewBox="-450 -430 900 520" style={{ overflow: "visible", display: "block", filter: `drop-shadow(0 0 10px ${p.accent})` }}>
          {/* the land: a horizon line with a boundary drawn round it on "whose land it was" */}
          <path d="M -440 60 L 440 60" stroke={p.cyan} strokeOpacity={0.5} strokeWidth={4} />
          <path d="M -420 60 Q -380 -10 -250 -20 T 0 -40 T 250 -20 T 420 60" fill="none" stroke={p.cyan} strokeWidth={4} strokeDasharray="14 12" opacity={k(t, land - 0.2, 0.5) * (1 - free)} />
          <g opacity={1 - free} transform={`translate(0 ${120 * free})`}>
            <rect x={-70} y={-10} width={140} height={70} fill="none" stroke={p.accent} strokeWidth={6} />
          </g>
          <g transform={`translate(${sx} ${-10 + 70 * free}) scale(${0.5 + 0.5 * rise})`} opacity={rise}>
            <Person x={0} y={0} h={300} color={free > 0.5 ? p.text : p.accent} raise={1 - free} walk={free > 0.5 ? (t - earth) * 6 : undefined} width={8} fill={free > 0.5 ? p.text : p.accent} />
          </g>
          <text x={0} y={-400} textAnchor="middle" fill={p.accent} opacity={win(t, land - 0.3, he2, 0.3, 0.3)} style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 30, letterSpacing: 5 }}>WHOSE LAND IT WAS</text>
          <text x={sx} y={-400} textAnchor="middle" fill={p.text} opacity={k(t, walks - 0.2, 0.3)} style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: 56, letterSpacing: 6 }}>IT WALKS</text>
        </svg>
      </Place>
      <Place x={ts.x} y={ts.y + 330} z={ts.z + 60}>
        <Foot text={footnote(tl, "he1")} o={o * win(t, king, he2 - 0.1, 0.4, 0.4)} p={p} />
      </Place>
    </>
  );
};

// =============================================================== Hebrew 3: betselem, as a shadow
const ShadowStation: React.FC<Ctx> = ({ tl, t, p, g }) => {
  const sh = C.shadow, s = S(tl, "he3"), e = E(tl, "he3");
  if (t < s - 1 || t > e + 1) return null;
  const shadow1 = T(tl, "he3", /^shadow/), surely = T(tl, "he3", /^surely/), goes = T(tl, "he3", /^goes/), shadow2 = T(tl, "he3", /^shadow/, 1), bets = T(tl, "he3", /^betselem/);
  const he = tl.design.hebrew_words?.[1];
  const o = win(t, s - 0.3, e + 0.4, 0.3, 0.4);
  const long = easeOut(k(t, goes - 0.2, 1.6));
  const walk = Math.max(0, t - s) * 5;
  return (
    <>
      <Place x={sh.x} y={sh.y - 470} z={sh.z} opacity={o * k(t, s, 0.3) * (1 - k(t, surely - 0.2, 0.3))}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <Big p={p} size={92}>TSELEM</Big>
          <div style={{ ...mono(32, p.cyan), marginTop: 6, opacity: k(t, shadow1 - 0.2, 0.3) }}>CAN EVEN MEAN · A SHADOW</div>
        </div>
      </Place>
      <Place x={sh.x} y={sh.y - 470} z={sh.z + 20} opacity={o * k(t, surely - 0.2, 0.3) * (1 - k(t, bets - 0.4, 0.3))}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ ...mono(26, p.cyan) }}>PSALM 39:6</div>
          <div style={{ fontFamily: FONT.serif, fontSize: 50, color: p.text, marginTop: 8 }}>Surely a man goes about <span style={{ color: p.accent, fontStyle: "italic", opacity: 0.4 + 0.6 * k(t, shadow2 - 0.2, 0.3) }}>as a shadow</span></div>
        </div>
      </Place>
      <Place x={sh.x} y={sh.y - 500} z={sh.z + 30} opacity={o * k(t, bets - 0.35, 0.3)}>
        <Drawn run={g.betselem} t={t} at={bets - 0.3} p={p} scale={0.55} per={0.1} glow={p.accent}
          translit={`${(he?.translit ?? "betselem").toUpperCase()} · ${(he?.ref ?? "").toUpperCase()}`} gloss={(he?.gloss ?? "").toUpperCase()} glossAt={bets + 0.3} />
      </Place>
      {/* a man walking, and his shadow stretching out along the ground ahead of him */}
      <Place x={sh.x} y={sh.y - 20} z={sh.z + 60} opacity={o * k(t, s - 0.2, 0.4)}>
        <svg width={1000} height={420} viewBox="-500 -340 1000 420" style={{ overflow: "visible", display: "block" }}>
          <path d="M -480 40 L 480 40" stroke={p.cyan} strokeOpacity={0.45} strokeWidth={4} />
          <g transform={`translate(-260 40) scale(${1 + 1.3 * long} 0.3) rotate(90)`} opacity={0.6 * k(t, s, 0.5)}>
            <Person x={0} y={0} h={300} color={p.grid2} walk={walk} width={26} fill={p.grid2} />
          </g>
          <g style={{ filter: `drop-shadow(0 0 10px ${p.accent})` }}>
            <Person x={-260} y={40} h={300} color={p.text} walk={walk} width={8} fill={p.text} />
          </g>
        </svg>
      </Place>
      <Place x={sh.x} y={sh.y + 300} z={sh.z + 60}>
        <Foot text={footnote(tl, "he3")} o={o * k(t, shadow1, 0.4)} p={p} />
      </Place>
    </>
  );
};

// =============================================================== Hebrew 4–5: Daniel's image of gold, and the three who stood
const GoldStation: React.FC<Ctx> = ({ tl, t, p, g }) => {
  const gd = C.gold, s = S(tl, "he4"), e = E(tl, "he5");
  if (t < s - 1 || t > e + 1) return null;
  const aram = T(tl, "he4", /^aramaic/), img = T(tl, "he4", /^image/), gold = T(tl, "he4", /^gold/), bow = T(tl, "he4", /^bow/), burn = T(tl, "he4", /^burn/);
  const he5 = S(tl, "he5"), three = T(tl, "he5", /^three/), bow2 = T(tl, "he5", /^bow/), already = T(tl, "he5", /^already/);
  const he = tl.design.hebrew_words?.[2];
  const o = win(t, s - 0.3, e + 0.4, 0.3, 0.4);
  const topO = o * (1 - k(t, he5 - 0.3, 0.4));
  const bent = easeOut(k(t, bow - 0.1, 0.6));
  const three3 = k(t, three - 0.2, 0.4);
  // a crowd in rows, bowing toward the statue; the three in the middle stay up
  const crowd: { x: number; y: number; h: number; mid: boolean }[] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 11; c++) {
    const x = (c - 5) * 82 + (r % 2) * 40 + (random(`gx${r}${c}`) - 0.5) * 18, y = 60 + r * 52;
    crowd.push({ x, y, h: 92 + r * 10, mid: r === 2 && c >= 4 && c <= 6 });
  }
  return (
    <>
      <Place x={gd.x} y={gd.y - 560} z={gd.z} opacity={topO * k(t, s, 0.3)}>
        <div style={{ ...mono(30, p.cyan), whiteSpace: "nowrap", textAlign: "center" }}>DANIEL’S ARAMAIC · DANIEL 3:1</div>
      </Place>
      <Place x={gd.x} y={gd.y - 340} z={gd.z + 20} opacity={topO * k(t, aram - 0.3, 0.3)}>
        <Drawn run={g.dehav} t={t} at={aram - 0.1} p={p} scale={0.5} per={0.09} glow={p.accent}
          translit={(he?.translit ?? "tselem di dehav").toUpperCase()} gloss={(he?.gloss ?? "").toUpperCase()} glossAt={gold} />
      </Place>
      <Place x={gd.x} y={gd.y - 150} z={gd.z + 40} opacity={topO * k(t, bow - 0.2, 0.3)}>
        <div style={{ display: "flex", gap: 110, alignItems: "baseline", whiteSpace: "nowrap" }}>
          <Big p={p} size={74} color={p.accent} glow={p.accent}>BOW</Big>
          <div style={{ ...mono(34, p.dim), opacity: k(t, burn - 0.3, 0.3) }}>OR</div>
          <div style={{ opacity: k(t, burn - 0.15, 0.25), transform: `scale(${pop(t, burn - 0.15) || 0.001})` }}><Big p={p} size={74} color={WARN} glow={WARN}>BURN</Big></div>
        </div>
      </Place>
      {/* the statue at the back, the crowd bowing before it */}
      <Place x={gd.x} y={gd.y + 40} z={gd.z + 60} opacity={o * k(t, img - 0.3, 0.5)}>
        <svg width={1000} height={520} viewBox="-500 -280 1000 520" style={{ overflow: "visible", display: "block" }}>
          <g style={{ filter: `drop-shadow(0 0 14px ${p.accent})` }} opacity={0.35 + 0.65 * (1 - three3 * 0.5)}>
            <rect x={-40} y={-30} width={80} height={60} fill="none" stroke={p.accent} strokeWidth={6} />
            <Person x={0} y={-30} h={190} color={p.accent} raise={1} width={9} fill={p.accent} />
          </g>
          {crowd.map((c, i) => (
            <g key={i} opacity={k(t, bow - 0.4 + (i % 11) * 0.02, 0.3)} style={c.mid ? { filter: `drop-shadow(0 0 ${12 * three3}px ${p.cyan})` } : undefined}>
              <Person x={c.x} y={c.y + 60} h={c.h} color={c.mid && three3 > 0 ? p.cyan : p.dim} bow={c.mid ? bent * (1 - three3) : bent * (0.9 + 0.1 * Math.sin(i))} width={5} fill={c.mid && three3 > 0 ? p.cyan : undefined} />
            </g>
          ))}
        </svg>
      </Place>
      <Place x={gd.x} y={gd.y - 330} z={gd.z + 60} opacity={o * k(t, bow2 - 0.3, 0.3)}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ ...mono(30, p.dim) }}>THEY WOULD NOT BOW TO THE KING’S</div>
          <div style={{ height: 18 }} />
          <div style={{ opacity: k(t, already - 0.15, 0.25), transform: `scale(${pop(t, already - 0.15) || 0.001})` }}>
            <Big p={p} size={80} color={p.accent} glow={p.accent}>THEY ALREADY</Big>
            <Big p={p} size={80} color={p.accent} glow={p.accent}>BORE GOD’S</Big>
          </div>
        </div>
      </Place>
    </>
  );
};

// =============================================================== Greek 1: the Septuagint makes tselem eikon
const BridgeStation: React.FC<Ctx> = ({ tl, t, p, g }) => {
  const br = tl.design.bridge;
  const s = S(tl, "gr1"), e = E(tl, "gr1");
  if (!br || t < s - 1.2 || t > e + 1) return null;
  const go = T(tl, "gr1", /^septuagint/), eikon = T(tl, "gr1", /^eikon$/), kat = T(tl, "gr1", /^kat$/), neb = T(tl, "gr1", /^nebuchadnezzar/), too = T(tl, "gr1", /^eikon$/, 1);
  const ot = C.ot, lx = C.lxx;
  const travel = k(t, go - 0.1, Math.max(0.6, eikon - go));
  const dots = 26;
  return (
    <>
      <Place x={ot.x} y={ot.y} z={ot.z} opacity={win(t, s - 0.6, eikon, 0.4, 0.5)} ry={8}>
        <Tablet lang={br.ot.lang} refText={br.ot.ref} text={br.ot.text} keys={[br.ot.key]} rtl p={p} hot={1 - travel} gloss={br.ot.gloss} width={820} />
      </Place>
      {Array.from({ length: dots }).map((_, i) => {
        const u = i / (dots - 1);
        const lit = k(travel, u - 0.04, 0.04);
        const x = ot.x + (lx.x - ot.x) * u, z = ot.z + (lx.z - ot.z) * u, y = ot.y + 60 - Math.sin(u * Math.PI) * 220;
        return (
          <Place key={i} x={x} y={y} z={z} opacity={win(t, go - 0.3, kat + 0.5, 0.3, 0.5) * (0.25 + 0.75 * lit)}>
            <div style={{ width: 18, height: 18, borderRadius: 20, background: lit > 0.5 ? p.accent : p.cyan, boxShadow: `0 0 ${10 + 24 * lit}px ${lit > 0.5 ? p.accent : p.cyan}` }} />
          </Place>
        );
      })}
      <Place x={lx.x} y={lx.y + 170} z={lx.z} opacity={win(t, go, e + 0.6, 0.4, 0.5)} ry={-8}>
        <Tablet lang={br.lxx.lang} refText={br.lxx.ref} text={br.lxx.text} keys={["κατ᾽", br.lxx.key]} p={p} hot={k(t, kat, 0.4)} gloss={br.lxx.gloss} glossO={k(t, T(tl, "gr1", /^after/) - 0.1, 0.4)} note={br.lxx.note} width={820} />
      </Place>
      <Place x={lx.x} y={lx.y - 330} z={lx.z + 60} opacity={win(t, eikon - 0.3, e + 0.6, 0.3, 0.5)}>
        <div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Drawn run={g.eikon} t={t} at={eikon - 0.25} p={p} scale={0.55} per={0.09} glow={p.accent} translit="EIKON · IMAGE" />
        </div>
      </Place>
      <Place x={lx.x} y={lx.y - 560} z={lx.z + 80} opacity={win(t, neb - 0.2, e + 0.6, 0.3, 0.5)}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, padding: "14px 28px", borderRadius: 999, border: `2px solid ${p.accent}`, background: PANEL, whiteSpace: "nowrap" }}>
          <svg width={50} height={80} viewBox="-25 -78 50 80" style={{ overflow: "visible" }}><Person x={0} y={0} h={70} color={p.accent} raise={1} width={4} fill={p.accent} /></svg>
          <div style={{ ...mono(28, p.text) }}>DANIEL 3:1 · <span style={{ color: p.accent, opacity: 0.4 + 0.6 * k(t, too - 0.1, 0.3) }}>EIKON TOO</span></div>
        </div>
      </Place>
    </>
  );
};

// =============================================================== Greek 2: the commandment's other word (the pull quote has the top)
const IdolStation: React.FC<Ctx> = ({ tl, t, p, g }) => {
  const id = C.idol, s = S(tl, "gr2"), e = E(tl, "gr2");
  if (t < s - 1 || t > e + 1) return null;
  const word = T(tl, "gr2", /^eidolon/), idol = T(tl, "gr2", /^idol/);
  const o = win(t, s - 0.3, e + 0.4, 0.3, 0.4);
  return (
    <>
      <Place x={id.x} y={id.y + 20} z={id.z} opacity={o * k(t, word - 0.3, 0.3)}>
        <Drawn run={g.eidolon} t={t} at={word - 0.25} p={p} scale={0.55} per={0.08} glow={p.accent} translit="EIDOLON · A LIKENESS THAT ONLY SEEMS" />
      </Place>
      <Place x={id.x} y={id.y + 290} z={id.z + 40} opacity={o * k(t, idol - 0.15, 0.25)} scale={pop(t, idol - 0.15) || 0.001}>
        <Big p={p} size={92} color={p.cyan} glow={p.cyan}>→ IDOL</Big>
      </Place>
    </>
  );
};

// =============================================================== Greek 3: Greek ranks them
const TiersStation: React.FC<Ctx> = ({ tl, t, p, g }) => {
  const tr = C.tiers, s = S(tl, "gr3"), e = E(tl, "gr3");
  if (t < s - 1 || t > e + 1) return null;
  const tiers: { word: string; gloss: string }[] = tl.design.greek_tiers ?? [];
  const runs = [g.eidos, g.eikon, g.eidolon];
  const ats = [T(tl, "gr3", /^eidos/), T(tl, "gr3", /^eikon/), T(tl, "gr3", /^eidolon/)];
  const forbid = T(tl, "gr3", /^forbidden/), made = T(tl, "gr3", /^made/), ranks = T(tl, "gr3", /^ranks/);
  const o = win(t, s - 0.3, e + 0.4, 0.3, 0.4);
  return (
    <>
      <Place x={tr.x} y={tr.y - 520} z={tr.z} opacity={o * k(t, ranks - 0.2, 0.3)}>
        <div style={{ ...mono(30, p.dim), whiteSpace: "nowrap" }}>GREEK RANKS THEM</div>
      </Place>
      {tiers.map((tier, i) => {
        const a = ats[i], lit = i === 1 ? k(t, made - 0.1, 0.3) : 0, struck = i === 2;
        const dim = i === 2 ? 0.45 * k(t, forbid + 0.3, 0.3) : 0;
        return (
          <Place key={tier.word} x={tr.x} y={tr.y - 330 + i * 230} z={tr.z + i * 30} opacity={o * k(t, a - 0.25, 0.3) * (1 - dim)} scale={(pop(t, a - 0.25) || 0.001) * (1 + 0.12 * lit)}>
            <div style={{ display: "flex", alignItems: "center", gap: 50, whiteSpace: "nowrap" }}>
              <div style={{ width: 430, display: "flex", justifyContent: "flex-end" }}>
                <DrawnWord run={runs[i]!} t={t} at={a - 0.2} per={0.07} color={i === 1 && lit > 0 ? p.accent : p.text} glow={i === 1 ? p.accent : p.cyan} scale={0.34} />
              </div>
              <div style={{ textAlign: "left", width: 470 }}>
                {struck
                  ? <Crossed t={t} at={forbid} p={p} size={66}>{tier.word}</Crossed>
                  : <div style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: 66, letterSpacing: 6, color: lit > 0 ? p.accent : p.text, textShadow: glowText(lit > 0 ? p.accent : p.cyan, 0.8 + lit) }}>{tier.word}</div>}
                <div style={{ ...mono(24, i === 1 ? p.accent : p.cyan), marginTop: 4 }}>{tier.gloss.toUpperCase()}</div>
              </div>
            </div>
          </Place>
        );
      })}
      <Place x={tr.x} y={tr.y + 330} z={tr.z + 80} opacity={o * k(t, made - 0.2, 0.3)}>
        <div style={{ ...mono(30, p.text), whiteSpace: "nowrap" }}>FORBIDDEN THE EIDOLON · <span style={{ color: p.accent }}>MADE THE EIKON</span></div>
      </Place>
    </>
  );
};

// =============================================================== Greek 4: the eikon of the aoratos God
const UnseenStation: React.FC<Ctx> = ({ tl, t, p, g }) => {
  const un = C.unseen, s = S(tl, "gr4"), e = E(tl, "gr4");
  if (t < s - 1 || t > e + 1) return null;
  const br = tl.design.bridge;
  const second = T(tl, "gr4", /^second/), eikon = T(tl, "gr4", /^eikon/), aor = T(tl, "gr4", /^aoratos/);
  const a = T(tl, "gr4", /^a$/), not = T(tl, "gr4", /^not/), horao = T(tl, "gr4", /^horao/), see = T(tl, "gr4", /^see$/), unseen = T(tl, "gr4", /^unseen/), made = T(tl, "gr4", /^made/);
  const o = win(t, s - 0.3, e + 0.4, 0.3, 0.4);
  const tabO = o * k(t, second - 0.3, 0.4) * (1 - k(t, unseen - 0.3, 0.4));
  const splitO = o * win(t, a - 0.3, unseen - 0.2, 0.3, 0.4);
  const piece = (txt: string, gl: string, at0: number, ga: number, color = p.text) => (
    <div style={{ textAlign: "center", opacity: k(t, at0 - 0.15, 0.25), transform: `scale(${pop(t, at0 - 0.15) || 0.001})` }}>
      <div style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: 100, letterSpacing: 8, color, textShadow: glowText(color === p.text ? p.cyan : color, 1) }}>{txt}</div>
      <div style={{ ...mono(30, p.cyan), marginTop: 2, opacity: k(t, ga - 0.1, 0.3) }}>{gl}</div>
    </div>
  );
  return (
    <>
      {br?.nt && (
        <Place x={un.x} y={un.y - 420} z={un.z} opacity={tabO}>
          <Tablet lang={br.nt.lang} refText={br.nt.ref} text={br.nt.text} keys={[br.nt.key, "ἀοράτου"]} p={p} hot={k(t, eikon, 0.4)} gloss={br.nt.gloss} glossO={k(t, aor + 0.4, 0.4)} width={900} />
        </Place>
      )}
      <Place x={un.x} y={un.y - 60} z={un.z + 40} opacity={o * k(t, aor - 0.3, 0.3) * (1 - k(t, a - 0.3, 0.3))}>
        <Drawn run={g.aoratos} t={t} at={aor - 0.25} p={p} scale={0.55} per={0.07} glow={p.accent} translit="AORATOS · INVISIBLE" />
      </Place>
      <Place x={un.x} y={un.y - 30} z={un.z + 40} opacity={splitO}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 40, whiteSpace: "nowrap" }}>
          {piece("A", "NOT", a, not, p.accent)}
          <div style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: 100, color: p.dim, opacity: k(t, horao - 0.3, 0.3) }}>+</div>
          {piece("HORAO", "TO SEE", horao, see)}
        </div>
      </Place>
      <Place x={un.x} y={un.y - 280} z={un.z + 60} opacity={o * k(t, unseen - 0.2, 0.3)}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ transform: `scale(${pop(t, unseen - 0.2) || 0.001})` }}><Big p={p} size={96}>THE UNSEEN</Big></div>
          <div style={{ height: 20 }} />
          <div style={{ opacity: k(t, made - 0.15, 0.25), transform: `scale(${pop(t, made - 0.15) || 0.001})` }}><Big p={p} size={96} color={p.accent} glow={p.accent}>MADE SEEN</Big></div>
        </div>
      </Place>
      <Place x={un.x} y={un.y + 120} z={un.z + 20} opacity={o * k(t, made - 0.1, 0.6)}>
        <Frame w={300} h={340} p={p} draw={1} fill={easeOut(k(t, made, 0.8))} />
      </Place>
    </>
  );
};

// =============================================================== Greek 5: charakter, the mark a seal leaves in wax (the pull quote has the top)
const SealStation: React.FC<Ctx> = ({ tl, t, p, g }) => {
  const sl = C.seal, s = S(tl, "gr5"), e = E(tl, "gr5");
  if (t < s - 1 || t > e + 1) return null;
  const word = T(tl, "gr5", /^charakter/), mark = T(tl, "gr5", /^mark/), seal = T(tl, "gr5", /^seal/), wax = T(tl, "gr5", /^wax/);
  const o = win(t, s - 0.3, e + 0.4, 0.3, 0.4);
  const press = k(t, seal - 0.2, 0.35) * (1 - k(t, wax - 0.1, 0.4)); // the seal comes down, then lifts
  const shown = k(t, wax - 0.1, 0.4);
  return (
    <>
      <Place x={sl.x - 230} y={sl.y + 40} z={sl.z} opacity={o * k(t, word - 0.3, 0.3)}>
        <Drawn run={g.charakter} t={t} at={word - 0.25} p={p} scale={0.46} per={0.07} glow={p.accent} translit="CHARAKTER" gloss="THE MARK A SEAL LEAVES" glossAt={mark} />
      </Place>
      <Place x={sl.x + 300} y={sl.y + 130} z={sl.z + 40} opacity={o * k(t, mark - 0.4, 0.3)}>
        <svg width={360} height={420} viewBox="-180 -300 360 420" style={{ overflow: "visible", display: "block" }}>
          {/* wax */}
          <ellipse cx={0} cy={60} rx={150} ry={46} fill={p.accent} opacity={0.85} style={{ filter: `drop-shadow(0 0 18px ${p.accent})` }} />
          <ellipse cx={0} cy={60} rx={120} ry={34} fill="none" stroke="#7a4b00" strokeWidth={4} opacity={shown} />
          <text x={0} y={72} textAnchor="middle" fill="#5a3500" opacity={shown} style={{ fontFamily: FONT.serif, fontWeight: 700, fontSize: 44 }}>Χ</text>
          {/* the seal, coming down and lifting off */}
          <g transform={`translate(0 ${-200 + 230 * press})`} style={{ filter: `drop-shadow(0 0 10px ${p.cyan})` }}>
            <rect x={-26} y={-110} width={52} height={110} rx={10} fill="none" stroke={p.cyan} strokeWidth={6} />
            <ellipse cx={0} cy={0} rx={70} ry={20} fill={PANEL} stroke={p.cyan} strokeWidth={6} />
          </g>
        </svg>
      </Place>
      <Place x={sl.x} y={sl.y + 360} z={sl.z + 60}>
        <Foot text={footnote(tl, "gr5")} o={o * k(t, word + 0.6, 0.4)} p={p} />
      </Place>
    </>
  );
};

// =============================================================== Greek 6–7: a shadow, not the eikon; then the light that casts it
const SkiaStation: React.FC<Ctx> = ({ tl, t, p, g }) => {
  const sk = C.skia, s = S(tl, "gr6"), e = E(tl, "gr7");
  if (t < s - 1 || t > e + 1) return null;
  const shadow = T(tl, "gr6", /^shadow/), eikon = T(tl, "gr6", /^eikon/);
  const gr7 = S(tl, "gr7"), not = T(tl, "gr7", /^not/), reality = T(tl, "gr7", /^reality/), cast = T(tl, "gr7", /^cast/);
  const o = win(t, s - 0.3, e + 0.4, 0.3, 0.4);
  const o6 = o * (1 - k(t, gr7 - 0.4, 0.4));
  const light = easeOut(k(t, reality - 0.3, 0.9));
  const shadows = easeOut(k(t, cast - 0.2, 0.9));
  const things = [-300, 0, 300];
  return (
    <>
      {/* gr6, under the pull quote */}
      <Place x={sk.x - 220} y={sk.y + 60} z={sk.z} opacity={o6 * k(t, shadow - 0.3, 0.3)}>
        <Drawn run={g.skia} t={t} at={shadow - 0.25} p={p} scale={0.5} per={0.1} glow={p.cyan} translit="SKIA · SHADOW" />
      </Place>
      <Place x={sk.x + 250} y={sk.y + 100} z={sk.z + 40} opacity={o6 * k(t, eikon - 0.2, 0.3)}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ ...mono(28, p.dim) }}>NOT</div>
          <Big p={p} size={78} color={p.accent} glow={p.accent}>THE EIKON</Big>
          <div style={{ ...mono(28, p.dim) }}>ITSELF</div>
        </div>
      </Place>
      {/* gr7, the turn */}
      <Place x={sk.x} y={sk.y - 470} z={sk.z + 40} opacity={o * k(t, not - 0.3, 0.3)}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap", padding: "26px 40px", borderRadius: 26, background: PANEL, border: `2px solid ${p.accent}55` }}>
          <div style={{ ...mono(36, p.text) }}>CHRIST IS</div>
          <Crossed t={t} at={not + 0.35} p={p} size={84}>A SHADOW</Crossed>
          <div style={{ height: 22 }} />
          <div style={{ opacity: k(t, reality - 0.15, 0.25), transform: `scale(${pop(t, reality - 0.15) || 0.001})` }}>
            <Big p={p} size={72} color={p.accent} glow={p.accent}>THE REALITY</Big>
            <Big p={p} size={60} color={p.accent} glow={p.accent}>THAT CAST THE SHADOWS</Big>
          </div>
        </div>
      </Place>
      <Place x={sk.x} y={sk.y + 120} z={sk.z + 20} opacity={o * k(t, gr7 - 0.3, 0.4)}>
        <svg width={1000} height={520} viewBox="-500 -300 1000 520" style={{ overflow: "visible", display: "block" }}>
          <defs>
            <radialGradient id="src">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="35%" stopColor={p.accent} />
              <stop offset="100%" stopColor={p.accent} stopOpacity={0} />
            </radialGradient>
          </defs>
          <circle cx={0} cy={-170} r={40 + 120 * light} fill="url(#src)" opacity={light} />
          {Array.from({ length: 14 }).map((_, i) => {
            const a = (i / 14) * Math.PI * 2 + t * 0.15;
            return <line key={i} x1={Math.cos(a) * 60} y1={-170 + Math.sin(a) * 60} x2={Math.cos(a) * (60 + 220 * light)} y2={-170 + Math.sin(a) * (60 + 220 * light)} stroke={p.accent} strokeWidth={4} opacity={0.5 * light} />;
          })}
          <path d="M -480 120 L 480 120" stroke={p.cyan} strokeOpacity={0.45} strokeWidth={4} />
          {things.map((x, i) => {
            const dir = x === 0 ? 0 : Math.sign(x), len = 120 + 160 * shadows;
            return (
              <g key={i}>
                <path d={`M ${x - 22} 120 L ${x + 22} 120 L ${x + dir * len * 0.9 + 30} ${120 + len * 0.55} L ${x + dir * len * 0.9 - 30} ${120 + len * 0.55} Z`} fill={p.skyTop} stroke={p.grid2} strokeOpacity={0.5} strokeWidth={3} opacity={0.85 * shadows} />
                <g style={{ filter: `drop-shadow(0 0 8px ${p.accent})` }}>
                  {i === 1
                    ? <path d={`M ${x - 95} 120 L ${x} -10 L ${x + 95} 120 Z`} fill="none" stroke={p.text} strokeWidth={6} />
                    : <Person x={x} y={120} h={190} color={p.text} raise={i === 0 ? 1 : 0} width={6} fill={p.text} />}
                </g>
              </g>
            );
          })}
        </svg>
      </Place>
    </>
  );
};

// =============================================================== The Everyday
const EverydayStation: React.FC<Ctx> = ({ tl, t, p }) => {
  const s = S(tl, "ev1"), e = E(tl, "ev3");
  if (t < s - 1.2 || t > e + 1.2) return null;
  const ic = C.icons, pn = C.panel, fr = C.frame, ev = tl.design.everyday ?? {};
  // ev1: Icon is eikon; tap one and it opens
  const icon = T(tl, "ev1", /^icon/), eik = T(tl, "ev1", /^eikon/), tap = T(tl, "ev1", /^tap/), opens = T(tl, "ev1", /^opens/), stands = T(tl, "ev1", /^stands/);
  const o1 = win(t, s - 0.4, E(tl, "ev1") + 0.4, 0.3, 0.4);
  const press = k(t, tap, 0.15) * (1 - k(t, tap + 0.2, 0.2));
  const door = easeOut(k(t, opens - 0.1, 0.8));
  const shapes = ["circle", "square", "tri", "wave", "star", "ring", "bars", "dot", "cross"];
  // ev2: the verse on a panel
  const l = line(tl, "ev2"), o2 = win(t, l.start - 0.3, l.end + 0.3, 0.3, 0.4);
  // ev3: imaginary crossed; the unseen made seen; Christ fully, us slowly
  const inv = T(tl, "ev3", /^invisible/), christ = T(tl, "ev3", /^christ/), fully = T(tl, "ev3", /^fully/), us = T(tl, "ev3", /^us$/), him = T(tl, "ev3", /^him/);
  const o3 = win(t, S(tl, "ev3") - 0.3, e + 0.3, 0.3, 0.4);
  const slow = k(t, us - 0.1, Math.max(0.5, him + 0.4 - us));
  return (
    <>
      <Place x={ic.x} y={ic.y - 520} z={ic.z} opacity={o1 * k(t, icon - 0.2, 0.3)}>
        <div style={{ display: "flex", gap: 30, alignItems: "baseline", whiteSpace: "nowrap" }}>
          <Big p={p} size={78}>ICON</Big>
          <div style={{ ...mono(34, p.dim), opacity: k(t, eik - 0.2, 0.3) }}>=</div>
          <div style={{ opacity: k(t, eik - 0.15, 0.25), transform: `scale(${pop(t, eik - 0.15) || 0.001})` }}><Big p={p} size={78} color={p.accent} glow={p.accent}>EIKON</Big></div>
        </div>
      </Place>
      <Place x={ic.x} y={ic.y - 40} z={ic.z + 30} opacity={o1}>
        <div style={{ position: "relative", width: 640, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 44, padding: 40, borderRadius: 48, border: `3px solid ${p.dim}66`, background: PANEL }}>
          {shapes.map((sh, i) => {
            const hot = i === 4;
            const sc = hot ? 1 - 0.12 * press + 0.1 * door : 1;
            const col = hot ? p.accent : i % 2 ? p.cyan : p.grid2;
            return (
              <div key={sh} style={{ height: 150, borderRadius: 34, border: `4px solid ${col}`, background: `${col}22`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${sc})`, boxShadow: hot && door > 0 ? `0 0 ${60 * door}px ${p.accent}` : undefined, opacity: hot ? 1 : 1 - 0.6 * door }}>
                <svg width={80} height={80} viewBox="-40 -40 80 80">
                  {sh === "circle" && <circle r={26} fill="none" stroke={col} strokeWidth={6} />}
                  {sh === "square" && <rect x={-24} y={-24} width={48} height={48} rx={8} fill="none" stroke={col} strokeWidth={6} />}
                  {sh === "tri" && <path d="M 0 -28 L 26 22 L -26 22 Z" fill="none" stroke={col} strokeWidth={6} />}
                  {sh === "wave" && <path d="M -30 0 Q -15 -20 0 0 T 30 0" fill="none" stroke={col} strokeWidth={6} />}
                  {sh === "star" && <path d="M 0 -30 L 8 -8 L 30 -8 L 12 6 L 18 28 L 0 15 L -18 28 L -12 6 L -30 -8 L -8 -8 Z" fill={col} />}
                  {sh === "ring" && <><circle r={26} fill="none" stroke={col} strokeWidth={4} /><circle r={10} fill={col} /></>}
                  {sh === "bars" && <><rect x={-24} y={-6} width={10} height={30} fill={col} /><rect x={-5} y={-20} width={10} height={44} fill={col} /><rect x={14} y={-30} width={10} height={54} fill={col} /></>}
                  {sh === "dot" && <circle r={12} fill={col} />}
                  {sh === "cross" && <path d="M -24 0 H 24 M 0 -24 V 24" stroke={col} strokeWidth={6} />}
                </svg>
              </div>
            );
          })}
          {/* a door of light opens from the tapped icon */}
          <div style={{ position: "absolute", left: "50%", top: "50%", width: 30 + 260 * door, height: 40 + 420 * door, transform: "translate(-50%, -50%)", borderRadius: 16, background: `linear-gradient(180deg, #ffffff, ${p.accent} 45%, ${p.accent}00)`, opacity: door * 0.9, boxShadow: `0 0 ${90 * door}px ${p.accent}` }} />
        </div>
      </Place>
      <Place x={ic.x} y={ic.y + 330} z={ic.z + 60} opacity={o1 * k(t, stands - 0.2, 0.3)}>
        <div style={{ ...mono(30, p.text), whiteSpace: "nowrap" }}>IT OPENS WHAT IT STANDS FOR</div>
      </Place>
      {/* 2 Corinthians 3:18 */}
      <Place x={pn.x} y={pn.y - 200} z={pn.z} opacity={o2}>
        <div style={{ width: 940, textAlign: "center", padding: "30px 36px", borderRadius: 26, background: PANEL, border: `2px solid ${p.accent}66` }}>
          <div style={{ ...mono(28, p.cyan), marginBottom: 14 }}>{(l.quote?.ref ?? ev.ref ?? "").toUpperCase()}{l.quote?.translation ? ` · ${l.quote.translation}` : ""}</div>
          <div style={{ fontFamily: FONT.serif, fontSize: 54, lineHeight: 1.3, color: p.text }}>
            {l.words.map((w, i) => {
              const ow = k(t, w.s - 0.06, 0.14), hot = /^image|^glory|^unveiled/i.test(w.w);
              return <span key={i} style={{ display: "inline-block", marginRight: 15, opacity: ow, transform: `translateY(${(1 - ow) * 14}px)`, color: hot ? p.accent : undefined, textShadow: hot ? glowText(p.accent, 0.7) : `0 0 18px ${p.cyan}55` }}>{w.w}</span>;
            })}
          </div>
        </div>
      </Place>
      {/* the question again: not imaginary; the unseen, made seen; Christ fully, us slowly */}
      <Place x={fr.x} y={fr.y - 430} z={fr.z} opacity={o3}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap", padding: "22px 44px", borderRadius: 26, background: PANEL, border: `2px solid ${p.accent}55` }}>
          <div style={{ opacity: k(t, inv - 0.4, 0.3) }}><Crossed t={t} at={inv + 0.3} p={p} size={62}>{ev.crossed ?? "IMAGINARY"}</Crossed></div>
          {(ev.lines ?? []).map((s2: string, i: number) => {
            const a = i === 0 ? christ - 0.3 : fully - 0.2;
            return <div key={i} style={{ opacity: k(t, a, 0.25), transform: `scale(${pop(t, a) || 0.001})` }}><Big p={p} size={78} color={i ? p.cyan : p.text} glow={i ? p.cyan : p.accent}>{s2}</Big></div>;
          })}
        </div>
      </Place>
      <Place x={fr.x - 190} y={fr.y + 40} z={fr.z + 40} opacity={o3 * k(t, christ - 0.3, 0.4)}>
        <Frame w={260} h={310} p={p} draw={easeOut(k(t, christ - 0.3, 0.6))} fill={easeOut(k(t, christ, 0.5))} label="CHRIST · FULLY" labelO={k(t, fully - 0.2, 0.3)} />
      </Place>
      <Place x={fr.x + 190} y={fr.y + 40} z={fr.z + 40} opacity={o3 * k(t, us - 0.3, 0.4)}>
        <Frame w={260} h={310} p={p} draw={easeOut(k(t, us - 0.3, 0.6))} fill={0.85 * slow} label="US · SLOWLY" labelO={k(t, us + 0.2, 0.3)} />
      </Place>
    </>
  );
};

// =============================================================== The game: Form
const ForgeStation: React.FC<Ctx> = ({ tl, t, p }) => {
  const tw = C.tower;
  const s = S(tl, "gm1");
  if (t < s - 1.5) return null;
  const until = T(tl, "gm1", /^until/), card = T(tl, "gm1", /^form$/), top = T(tl, "gm1", /^top/), sheol = T(tl, "gm1", /^sheol/), find = S(tl, "gm2");
  const back = tl.card.back_src;
  const shrink = k(t, find, 0.6);
  const hand = { x: tw.x, y: tw.y + 420 };
  const lift = easeOut(k(t, top - 0.2, 0.8)), raise = easeOut(k(t, sheol - 0.3, 0.8));
  return (
    <>
      <Place x={tw.x} y={tw.y - 560} z={tw.z - 40} opacity={win(t, until - 0.2, card - 0.2, 0.3, 0.4)}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ fontFamily: FONT.serif, fontStyle: "italic", fontSize: 54, color: p.text }}>until Christ is <span style={{ color: p.accent }}>formed</span> in you</div>
          <div style={{ ...mono(26, p.dim), marginTop: 6 }}>GALATIANS 4:19</div>
        </div>
      </Place>
      {/* the Tower: a stack of card backs */}
      {Array.from({ length: 12 }).map((_, i) => (
        <Place key={`s${i}`} x={tw.x - 360} y={tw.y + 330 - i * 14} z={tw.z - 120} rx={75} opacity={k(t, s - 0.5, 0.5)}>
          <CardBack w={190} p={p} src={back} asp={tl.card.back_asp} />
        </Place>
      ))}
      <Place x={tw.x - 360} y={tw.y + 140} z={tw.z - 120} opacity={k(t, s - 0.3, 0.5) * (1 - shrink)}>
        <div style={{ ...mono(36, k(t, top - 0.2, 0.3) > 0 ? p.accent : p.dim) }}>THE TOWER</div>
      </Place>
      {/* Sheol: a pile of spent cards on the right */}
      {Array.from({ length: 7 }).map((_, i) => (
        <Place key={`sh${i}`} x={tw.x + 360 + (random(`shx${i}`) - 0.5) * 80} y={tw.y + 360 - i * 10} z={tw.z - 80} rx={78} rz={(random(`shr${i}`) - 0.5) * 50} opacity={k(t, s - 0.2, 0.5) * 0.85}>
          <CardBack w={170} p={p} src={back} asp={tl.card.back_asp} />
        </Place>
      ))}
      <Place x={tw.x + 360} y={tw.y + 170} z={tw.z - 80} opacity={k(t, s - 0.1, 0.5) * (1 - shrink)}>
        <div style={{ ...mono(36, k(t, sheol - 0.2, 0.3) > 0 ? p.accent : p.dim) }}>SHEOL</div>
      </Place>
      {/* the card itself spins in */}
      <Place x={tw.x} y={tw.y - 60} z={tw.z} ry={(1 - easeOut(k(t, card - 0.4, 0.9))) * 180} opacity={k(t, card - 0.4, 0.3)} scale={1 - 0.25 * shrink}>
        <div style={{ filter: `drop-shadow(0 0 30px ${p.accent}88)` }}><CardFace card={tl.card} width={460} /></div>
      </Place>
      {/* the top card of the Tower to the hand, then one of its type up out of Sheol beside it */}
      {lift > 0 && (
        <Place x={tw.x - 360 + (hand.x - 90 - (tw.x - 360)) * lift} y={tw.y + 170 + (hand.y - tw.y - 170) * lift - 260 * Math.sin(lift * Math.PI)} z={tw.z + 160} rz={-8 * lift} opacity={1 - k(t, find, 0.5)}>
          <CardBack w={150} p={p} glow={lift} src={back} asp={tl.card.back_asp} />
        </Place>
      )}
      {raise > 0 && (
        <Place x={tw.x + 360 + (hand.x + 90 - (tw.x + 360)) * raise} y={tw.y + 300 + (hand.y - tw.y - 300) * raise - 300 * Math.sin(raise * Math.PI)} z={tw.z + 170} rz={8 * raise} opacity={1 - k(t, find, 0.5)}>
          <CardBack w={150} p={p} glow={raise} src={back} asp={tl.card.back_asp} />
        </Place>
      )}
    </>
  );
};

export const ImageStations: React.FC<Ctx> = (ctx) => (
  <>
    <WordStation {...ctx} />
    <TselemStation {...ctx} />
    <ShadowStation {...ctx} />
    <GoldStation {...ctx} />
    <BridgeStation {...ctx} />
    <IdolStation {...ctx} />
    <TiersStation {...ctx} />
    <UnseenStation {...ctx} />
    <SealStation {...ctx} />
    <SkiaStation {...ctx} />
    <EverydayStation {...ctx} />
    <ForgeStation {...ctx} />
  </>
);

// =============================================================== the camera
type Shot = { t: number; ease?: Key["ease"]; pos: [number, number, number]; look?: [number, number, number]; rz?: number };
const key = (s: Shot): Key => {
  const [x, y, z] = s.pos;
  const look = s.look ?? [x, y, z - P];
  return { t: s.t, ease: s.ease, x, y, z, rz: s.rz ?? 0, ...aim(x, y, z, ...look) };
};
const front = (a: V, dist = P, dx = 0, dy = 0): [number, number, number] => [a.x + dx, a.y + dy, a.z + dist];
const pt = (a: V, dy = 0): [number, number, number] => [a.x, a.y + dy, a.z];

export function imageCameraKeys(tl: Timeline) {
  const Tm = (id: string, re?: RegExp, n = 0) => at(tl, id, re, n);
  const St = (id: string) => S(tl, id), En = (id: string) => E(tl, id);
  const warp = tl.warp, v = AT.verse;
  const { word: w, tselem: ts, shadow: sh, gold: gd, ot, lxx, idol: id, tiers: tr, unseen: un, seal: sl, skia: sk, icons: ic, panel: pn, frame: fr, tower: tw } = C;
  /** dive from one station to the next: lift up over the words (so the camera never flies through them), then speed down into the next */
  const dive = (t0: number, t1: number, from: V, to: V, rz = -10): Shot[] => [
    { t: t0, ease: "soft", pos: front(from, P + 300), look: pt(from), rz: 0 },
    { t: t0 + (t1 - t0) * 0.4, ease: "inOut", pos: [from.x + (to.x - from.x) * 0.2, from.y - 1000, from.z + 300], look: [to.x, to.y - 400, to.z], rz: rz * 0.5 },
    { t: t1, ease: "out", pos: front(to, P + 650), look: pt(to), rz: rz * 0.15 },
  ];
  const shots: Shot[] = [
    // 1. Cold open: Genesis typed into the void, then Colossians; slow push with a little drift.
    { t: 0, pos: front(v, P + 260, -50, 20), look: pt(v), rz: 2 },
    { t: En("ask"), ease: "soft", pos: front(v, P + 180, 30, 10), look: pt(v), rz: -1 },
    { t: Tm("verse", /^invisible/), ease: "soft", pos: front(v, P + 200, 0, 40), look: pt(v, 40), rz: 0 },
    // 2. The title card (TitleCard.tsx).
    { t: Tm("intro", /^now/), ease: "inOut", pos: [0, -400, 1500], look: [0, -360, -1300] },
    { t: Tm("intro", /^hypertext/), ease: "soft", pos: [0, -410, 1560], look: [0, -380, -1300], rz: -0.6 },
    { t: warp.start, ease: "soft", pos: [0, -420, 1380], look: [0, -410, -1300], rz: 0.4 },
    // 3. The jump, arriving at IMAGE and the empty frame.
    { t: (warp.start + warp.end) / 2, ease: "expoIn", pos: [0, -340, -3500], look: [0, -330, -9000], rz: 28 },
    { t: warp.end, ease: "expoOut", pos: front(w, P + 360, 0, -100), look: pt(w, -100), rz: 0 },
    // 4. English: the question, then imago and imitari, IMitate and IMAGine.
    { t: Tm("en1", /^invisible/), ease: "soft", pos: front(w, P + 300, -40, -80), look: pt(w, -80), rz: -1 },
    { t: Tm("en2", /^imago/), ease: "inOut", pos: front(w, P + 300, 50, -150), look: pt(w, -150), rz: 1 },
    { t: En("en2"), ease: "soft", pos: front(w, P + 300, -40, -120), look: pt(w, -120), rz: -1 },
    // 5. The false friend.
    { t: Tm("en3", /^false/), ease: "inOut", pos: front(w, P + 370, 0, 60), look: [w.x, w.y + 60, w.z + 100], rz: 0 },
    { t: En("en3"), ease: "soft", pos: front(w, P + 350, 40, 40), look: [w.x, w.y + 40, w.z + 100], rz: 1 },
    // 6. The turn: copies what you see, an image of the unseen; hold on it.
    { t: Tm("en4", /^copies/), ease: "inOut", pos: front(w, P + 300, 0, -40), look: pt(w, -40) },
    { t: En("en4") + 0.4, ease: "soft", pos: front(w, P + 340, 0, -30), look: pt(w, -30) },
    ...dive(St("he1") - 0.7, St("he1") + 0.45, w, ts, -12),
    // 7. Tselem, a statue; the king's statue over the land.
    { t: Tm("he1", /^statue/), ease: "soft", pos: front(ts, P + 330, 0, -150), look: pt(ts, -150) },
    { t: Tm("he1", /^king/), ease: "inOut", pos: front(ts, P + 400, -60, -60), look: pt(ts, -60), rz: -1 },
    { t: En("he1"), ease: "soft", pos: front(ts, P + 370, 60, -60), look: pt(ts, -60), rz: 1 },
    // 8. Genesis 1:26: dominion; the image steps down and walks.
    { t: Tm("he2", /^dominion/), ease: "inOut", pos: front(ts, P + 400, 0, -150), look: pt(ts, -150) },
    { t: Tm("he2", /^walks/), ease: "soft", pos: front(ts, P + 370, 120, -100), look: [ts.x + 120, ts.y - 100, ts.z], rz: 1.5 },
    ...dive(En("he2") + 0.3, St("he3") + 0.3, ts, sh, 8),
    // 9. Betselem: down along the shadow.
    { t: Tm("he3", /^surely/), ease: "soft", pos: front(sh, P + 360, -40, -150), look: pt(sh, -150), rz: -1 },
    { t: Tm("he3", /^betselem/), ease: "inOut", pos: front(sh, P + 400, 40, -150), look: pt(sh, -150), rz: 1 },
    ...dive(En("he3") + 0.1, St("he4") + 0.5, sh, gd, -8),
    // 10. Daniel: the image of gold, bow or burn; the three who stood.
    { t: Tm("he4", /^gold/), ease: "soft", pos: front(gd, P + 430, 0, -200), look: pt(gd, -200) },
    { t: Tm("he4", /^burn/), ease: "inOut", pos: front(gd, P + 460, -40, -150), look: pt(gd, -150), rz: -1 },
    { t: Tm("he5", /^three/), ease: "inOut", pos: front(gd, P + 400, 0, -80), look: pt(gd, -80), rz: 0 },
    { t: En("he5") + 0.5, ease: "soft", pos: front(gd, P + 360, 0, -120), look: pt(gd, -120) },
    // 11. The Septuagint: from the Hebrew page along the bridge to the Greek page.
    ...dive(En("he5") + 0.6, St("gr1") + 0.1, gd, ot, -6),
    { t: Tm("gr1", /^septuagint/), ease: "soft", pos: front(ot, P + 260, 320, -60), look: [ot.x + 160, ot.y, ot.z - 300] },
    { t: Tm("gr1", /^kat$/), ease: "inOut", pos: front(lxx, P + 290, -240, 0), look: pt(lxx, 0), rz: -2 },
    { t: Tm("gr1", /^nebuchadnezzar/), ease: "inOut", pos: front(lxx, P + 400, -60, 40), look: pt(lxx, 40), rz: 0 },
    ...dive(En("gr1") + 0.1, St("gr2") + 0.4, lxx, id, -4),
    // 12. Eidolon under the Exodus pull quote: look high so the word sits below the quote.
    { t: Tm("gr2", /^shall/), ease: "soft", pos: front(id, P + 300, 0, -60), look: pt(id, -60) },
    { t: En("gr2"), ease: "soft", pos: front(id, P + 330, 0, -60), look: pt(id, -60) },
    ...dive(En("gr2") + 0.05, St("gr3") + 0.5, id, tr, 4),
    // 13. The three tiers.
    { t: Tm("gr3", /^eikon/), ease: "soft", pos: front(tr, P + 460, 0, -150), look: pt(tr, -150) },
    { t: Tm("gr3", /^forbidden/), ease: "inOut", pos: front(tr, P + 450, 40, -110), look: pt(tr, -110), rz: 1 },
    { t: En("gr3") + 0.3, ease: "soft", pos: front(tr, P + 430, -30, -110), look: pt(tr, -110), rz: -1 },
    ...dive(En("gr3") + 0.4, St("gr4") + 0.6, tr, un, 6),
    // 14. Col 1:15 in Greek; aoratos split; the unseen, made seen.
    { t: Tm("gr4", /^aoratos/), ease: "soft", pos: front(un, P + 430, 0, -220), look: pt(un, -220) },
    { t: Tm("gr4", /^horao/), ease: "inOut", pos: front(un, P + 350, 30, -80), look: pt(un, -80), rz: 1 },
    { t: Tm("gr4", /^unseen/), ease: "inOut", pos: front(un, P + 370, 0, -150), look: pt(un, -150) },
    { t: En("gr4") + 0.2, ease: "soft", pos: front(un, P + 350, 0, -140), look: pt(un, -140) },
    ...dive(En("gr4") + 0.3, St("gr5") + 0.4, un, sl, -6),
    // 15. Charakter: the seal comes down into the wax, under the Hebrews 1:3 pull quote.
    { t: Tm("gr5", /^charakter/), ease: "soft", pos: front(sl, P + 360, 0, 40), look: pt(sl, 40) },
    { t: Tm("gr5", /^wax/), ease: "inOut", pos: front(sl, P + 320, 60, 60), look: pt(sl, 60), rz: 1 },
    ...dive(En("gr5") + 0.1, St("gr6") + 0.4, sl, sk, 4),
    // 16. Skia under Hebrews 10:1; then the turn, facing the light that casts the shadows.
    { t: Tm("gr6", /^shadow/), ease: "soft", pos: front(sk, P + 360, 0, 40), look: pt(sk, 40) },
    { t: En("gr6"), ease: "soft", pos: front(sk, P + 370, 0, 30), look: pt(sk, 30) },
    { t: Tm("gr7", /^not/), ease: "inOut", pos: front(sk, P + 460, 0, -150), look: pt(sk, -150), rz: 0 },
    { t: Tm("gr7", /^reality/), ease: "inOut", pos: front(sk, P + 430, 0, -170), look: pt(sk, -170), rz: -1 },
    { t: En("gr7") + 0.6, ease: "soft", pos: front(sk, P + 370, 0, -160), look: pt(sk, -160), rz: 0 },
    // 17. The Everyday, at dawn: the icons; the verse; the two frames.
    ...dive(En("gr7") + 0.7, St("ev1") + 0.3, sk, ic, -5),
    { t: Tm("ev1", /^tap/), ease: "soft", pos: front(ic, P + 400, 0, -150), look: pt(ic, -150) },
    { t: Tm("ev1", /^opens/), ease: "inOut", pos: front(ic, P + 300, 0, -100), look: pt(ic, -100) },
    ...dive(En("ev1") - 0.1, St("ev2") + 0.6, ic, pn, 0),
    { t: Tm("ev2", /^glory/, 1), ease: "soft", pos: front(pn, P + 160, 0, -150), look: pt(pn, -150), rz: 0 },
    ...dive(En("ev2") - 0.1, St("ev3") + 0.6, pn, fr, 0),
    { t: Tm("ev3", /^christ/), ease: "soft", pos: front(fr, P + 400, 0, -120), look: pt(fr, -120), rz: -1 },
    { t: En("ev3"), ease: "soft", pos: front(fr, P + 360, 0, -110), look: pt(fr, -110) },
    { t: (En("ev3") + Tm("gm1", /^form$/)) / 2, ease: "inOut", pos: [0, -1300, fr.z + 300], look: [tw.x, tw.y - 200, tw.z], rz: 0 },
    // 18. The game: the Tower and Sheol; the Form card; the top card, then one from Sheol.
    { t: Tm("gm1", /^form$/), ease: "inOut", pos: [tw.x + 300, -300, tw.z + 2000], look: [tw.x, tw.y, tw.z] },
    { t: Tm("gm1", /^top/), ease: "soft", pos: [tw.x - 120, -240, tw.z + 1850], look: [tw.x, tw.y + 40, tw.z] },
    { t: Tm("gm2", /^find/), ease: "inOut", pos: [tw.x, -180, tw.z + 1350], look: [tw.x, -180, tw.z] },
    { t: tl.duration, ease: "soft", pos: [tw.x, -180, tw.z + 1290], look: [tw.x, -180, tw.z] },
  ];
  return resolveKeys(shots.sort((a, b) => a.t - b.t).map(key));
}

/** Ring gates: the warp tunnel, then gold frames behind IMAGE that the camera flies through to the Hebrew. */
export function imageGates(tl: Timeline, accent: string, cyan: string, grid: string): Gate[] {
  const out: Gate[] = [];
  for (let i = 0; i < 6; i++) out.push({ x: 0, y: -340, z: -1900 - i * 900, r: 520 - i * 10, color: i % 2 ? cyan : grid, opacity: 1, sides: 0 });
  for (let i = 0; i < 4; i++) out.push({ x: 0, y: -330, z: C.word.z - 2800 - i * 760, r: 620, color: i % 2 ? cyan : accent, opacity: 0.8, sides: 6, spin: i * 0.18 });
  return out;
}

/** Sound cues that belong to the picture (the build makes the files). */
export function imageSfx(tl: Timeline) {
  const Tm = (id: string, re?: RegExp, n = 0) => at(tl, id, re, n);
  const St = (id: string) => S(tl, id);
  const cues: { src: string; at: number; gain: number }[] = [{ src: "sting.wav", at: 0, gain: 0.3 }];
  for (const id of ["ask", "verse"]) for (const wd of line(tl, id).words) {
    const c = wd.w.toLowerCase().replace(/[^a-z]/g, "");
    if (c === tl.verse.highlight.toLowerCase()) cues.push({ src: id === "verse" ? "crush.wav" : "pop.wav", at: wd.s, gain: id === "verse" ? 0.6 : 0.35 });
    else if (["male", "female", "invisible", "firstborn"].includes(c)) cues.push({ src: "pop.wav", at: wd.s, gain: 0.22 });
  }
  cues.push({ src: "whoosh.wav", at: tl.warp.start - 0.2, gain: 0.75 });
  for (const [id, re] of [["en2", /^imago/], ["en2", /^root/], ["en2", /^imitate/], ["en2", /^imagine/]] as const) cues.push({ src: "pop.wav", at: Tm(id, re), gain: 0.26 });
  cues.push({ src: "crush.wav", at: Tm("en3", /^false/), gain: 0.35 });
  cues.push({ src: "pop.wav", at: Tm("en3", /^idol$/), gain: 0.25 });
  cues.push({ src: "pop.wav", at: Tm("en4", /^seen/), gain: 0.3 });
  for (const [a] of [["en4"], ["he2"], ["he3"], ["he5"], ["gr1"], ["gr2"], ["gr3"], ["gr4"], ["gr5"], ["gr7"], ["ev1"], ["ev2"]]) cues.push({ src: "whoosh.wav", at: E(tl, a) + 0.05, gain: 0.35 });
  cues.push({ src: "pop.wav", at: Tm("he1", /^king/), gain: 0.28 });
  cues.push({ src: "pop.wav", at: Tm("he2", /^dominion/), gain: 0.3 });
  cues.push({ src: "pop.wav", at: Tm("he2", /^walks/), gain: 0.28 });
  cues.push({ src: "pop.wav", at: Tm("he3", /^betselem/), gain: 0.28 });
  cues.push({ src: "crush.wav", at: Tm("he4", /^burn/), gain: 0.32 });
  cues.push({ src: "pop.wav", at: Tm("he5", /^already/), gain: 0.35 });
  cues.push({ src: "pop.wav", at: Tm("gr1", /^kat$/), gain: 0.28 });
  cues.push({ src: "pop.wav", at: Tm("gr2", /^idol/), gain: 0.3 });
  for (const re of [/^eidos/, /^eikon/, /^eidolon/]) cues.push({ src: "pop.wav", at: Tm("gr3", re), gain: 0.25 });
  cues.push({ src: "crush.wav", at: Tm("gr3", /^forbidden/), gain: 0.3 });
  cues.push({ src: "pop.wav", at: Tm("gr4", /^a$/), gain: 0.26 });
  cues.push({ src: "pop.wav", at: Tm("gr4", /^horao/), gain: 0.26 });
  cues.push({ src: "pop.wav", at: Tm("gr4", /^made/), gain: 0.32 });
  cues.push({ src: "crush.wav", at: Tm("gr5", /^seal/) + 0.1, gain: 0.3 });
  cues.push({ src: "crush.wav", at: Tm("gr7", /^not/) + 0.35, gain: 0.3 });
  cues.push({ src: "pop.wav", at: Tm("gr7", /^reality/), gain: 0.35 });
  cues.push({ src: "pop.wav", at: Tm("ev1", /^tap/), gain: 0.3 });
  cues.push({ src: "crush.wav", at: Tm("ev3", /^invisible/) + 0.3, gain: 0.28 });
  cues.push({ src: "pop.wav", at: Tm("ev3", /^christ/), gain: 0.3 });
  cues.push({ src: "whoosh.wav", at: St("gm1") - 0.4, gain: 0.45 });
  cues.push({ src: "pop.wav", at: Tm("gm1", /^top/), gain: 0.25 });
  cues.push({ src: "pop.wav", at: Tm("gm1", /^sheol/), gain: 0.25 });
  for (const s of tl.segments.slice(1)) cues.push({ src: "pop.wav", at: s.start, gain: 0.2 });
  return cues;
}

/** The sun rises on the intro; the light that casts the shadows shows on gr7; dawn comes with the Everyday. */
export function imageSky(tl: Timeline, t: number) {
  const intro = Math.min(interpolate(t, [S(tl, "intro") - 0.3, S(tl, "intro") + 0.5], [0, 1], clamp), interpolate(t, [tl.warp.end - 0.2, tl.warp.end + 0.2], [1, 0], clamp));
  const reality = Math.min(interpolate(t, [T(tl, "gr7", /^reality/) - 0.3, T(tl, "gr7", /^reality/) + 0.8], [0, 1], clamp), interpolate(t, [S(tl, "ev1") - 0.6, S(tl, "ev1") + 0.4], [1, 0.6], clamp));
  const dawn = interpolate(t, [S(tl, "ev1") - 0.8, S(tl, "ev1") + 0.6], [0, 1], clamp);
  return { sun: Math.max(intro, reality, dawn), floor: Math.max(intro * 0.9, reality * 0.6, dawn), dawn };
}

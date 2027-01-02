/**
 * Episode 002, Chance: its world. The cold open, title card, plates, captions and end card are
 * shared (Short.tsx); this file is what stands along the path after the jump, the camera move
 * that visits it, the gates, the picture's sound cues and the sky. Every time comes from the
 * narrator's words, so a new take re-times everything. docs/storyboard-002-chance.md is the prose.
 *
 * at() matches the words as the script spells them (pega, miqreh, synkyria), not as they were said.
 */
import React from "react";
import { interpolate, random } from "remotion";
import { CardFace } from "../components/CardFace";
import { FalseFriend } from "../components/FalseFriend";
import { FLOOR, type Gate } from "../engine/Backdrop";
import { P, resolveKeys, type Key } from "../engine/camera";
import { DrawnWord, glowText, Letter, type Run } from "../engine/Glyphs";
import { Place } from "../engine/Stage";
import { FONT } from "../fonts";
import { clamp } from "../lib";
import type { Palette } from "../theme";
import type { Line, Timeline } from "../types";
import { Beam, CardBack, easeOut, k, Label, mono, pop, win, type Ctx } from "./Stations";
import { aim, at, AT, end, line } from "./storyboard";

const WARN = "#ff5a6e";

// ---- where things are (x, y, z); the cold open and title card use the shared AT.verse / AT.title
export const C = {
  word: { x: 0, y: -330, z: -8000 },
  stars: { x: 0, y: -330, z: -15000 },
  pega: { x: 0, y: -330, z: -18500 },
  miqreh: { x: 0, y: -330, z: -22000 },
  well: { x: 420, y: -330, z: -25000 },
  ot: { x: -520, y: -330, z: -29000 },
  lxx: { x: 560, y: -330, z: -31200 },
  sym: { x: 60, y: -330, z: -33400 },
  synk: { x: -300, y: -330, z: -36500 },
  lord: { x: 0, y: -330, z: -40000 },
  split: { x: 0, y: -330, z: -44500 },
  lot: { x: 0, y: -330, z: -47500 },
  road: { x: 0, y: -330, z: -50000 },
  tower: { x: 0, y: -100, z: -54000 },
};
type V = { x: number; y: number; z: number };

const T = (tl: Timeline, id: string, re?: RegExp, n = 0) => at(tl, id, re, n);
const S = (tl: Timeline, id: string) => line(tl, id).start;
const E = (tl: Timeline, id: string) => end(tl, id);

/** A drawn word with its transliteration and gloss under it. */
const Drawn: React.FC<{ run?: Run; t: number; at: number; p: Palette; scale?: number; per?: number; translit?: string; gloss?: string; glossAt?: number; glow?: string; colorOf?: (i: number) => string | undefined }> = ({ run, t, at: a, p, scale = 0.7, per = 0.13, translit, gloss, glossAt, glow, colorOf }) => {
  if (!run) return null;
  return (
    <div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
      <DrawnWord run={run} t={t} at={a} per={per} color={p.text} glow={glow ?? p.grid} scale={scale} colorOf={colorOf} />
      {translit && <div style={{ ...mono(38, p.dim), marginTop: 6, opacity: k(t, a + 0.5), whiteSpace: "nowrap" }}>{translit}</div>}
      {gloss && <div style={{ ...mono(34, p.cyan), marginTop: 6, opacity: k(t, glossAt ?? a + 0.8), whiteSpace: "nowrap" }}>{gloss}</div>}
    </div>
  );
};

/** Three root letters stepping out right to left, each named as it lands. */
const RootLetters: React.FC<{ run?: Run; names: string[]; t: number; at: number; o: number; p: Palette; at0: V; dy: number }> = ({ run, names, t, at: a, o, p, at0, dy }) => {
  if (!run || o <= 0) return null;
  return (
    <>
      {run.clusters.map((_, i) => {
        const ai = a + i * 0.18;
        return (
          <Place key={i} x={at0.x + (1 - i) * 270} y={at0.y + dy} z={at0.z + 120 + i * 30} opacity={o * k(t, ai - 0.1, 0.2)} ry={(1 - i) * -10}>
            <div style={{ textAlign: "center" }}>
              <Letter run={run} i={i} draw={k(t, ai, 0.4)} fill={k(t, ai + 0.25, 0.3)} color={p.cyan} glow={p.cyan} scale={0.8} />
              <div style={{ ...mono(30, p.text), marginTop: -10 }}>{names[i]}</div>
            </div>
          </Place>
        );
      })}
    </>
  );
};

/** Two roads drawn in from either side, meeting at a point that lights. */
const Roads: React.FC<{ t: number; at: number; o: number; p: Palette; label?: string }> = ({ t, at: a, o, p, label }) => {
  if (o <= 0) return null;
  const d = k(t, a - 0.6, 0.8), hit = k(t, a, 0.3);
  const path = (dd: string, col: string) => (
    <>
      <path d={dd} fill="none" stroke={col} strokeWidth={22} opacity={0.18} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - d} strokeLinecap="round" />
      <path d={dd} fill="none" stroke={col} strokeWidth={7} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - d} strokeLinecap="round" />
    </>
  );
  return (
    <div style={{ opacity: o, textAlign: "center" }}>
      <svg width={900} height={300} viewBox="-450 -150 900 300" style={{ overflow: "visible", display: "block" }}>
        {path("M -440 140 C -250 130 -120 40 0 -60", p.cyan)}
        {path("M 440 140 C 250 130 120 40 0 -60", p.accent)}
        <circle cx={0} cy={-60} r={18 + 30 * hit * (1 + 0.15 * Math.sin(t * 8))} fill={p.text} opacity={hit} style={{ filter: `drop-shadow(0 0 20px ${p.accent}) drop-shadow(0 0 50px ${p.accent})` }} />
      </svg>
      {label && <div style={{ ...mono(34, p.text), marginTop: -20, opacity: hit }}>{label}</div>}
    </div>
  );
};

/** A page of text with some words lit. */
const Tablet: React.FC<{ lang: string; refText: string; text: string; keys: string[]; rtl?: boolean; p: Palette; hot: number; gloss?: string; glossO?: number; note?: string; width?: number }> = ({ lang, refText, text, keys, rtl, p, hot, gloss, glossO = 1, note, width = 860 }) => {
  const parts = text.split(" ");
  return (
    <div style={{ width, padding: "30px 38px 28px", borderRadius: 26, background: "rgba(20,3,6,0.74)", border: `2px solid ${p.cyan}88`, boxShadow: `0 0 40px ${p.grid}44, inset 0 0 60px ${p.grid}22`, textAlign: "center" }}>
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
  <div style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: size, letterSpacing: size * 0.08, color: color ?? p.text, textShadow: glowText(glow ?? p.grid, 1), whiteSpace: "nowrap", textAlign: "center" }}>{children}</div>
);

const Crossed: React.FC<{ children: React.ReactNode; t: number; at: number; p: Palette; size?: number }> = ({ children, t, at: a, p, size = 80 }) => (
  <div style={{ display: "inline-block", position: "relative", fontFamily: FONT.display, fontWeight: 700, fontSize: size, letterSpacing: size * 0.1, color: p.text, whiteSpace: "nowrap", opacity: 1 - 0.45 * k(t, a + 0.3, 0.3) }}>
    {children}
    <div style={{ position: "absolute", left: -12, top: "52%", height: 8, width: `${106 * k(t, a, 0.3)}%`, background: WARN, boxShadow: `0 0 14px ${WARN}` }} />
  </div>
);

// =============================================================== English: CHANCE falls
const WordStation: React.FC<Ctx> = ({ tl, t, p }) => {
  const w = C.word, d = tl.design;
  if (t < tl.warp.start || t > S(tl, "he1") + 0.5) return null;
  const french = T(tl, "en1", /french/), cadere = T(tl, "en1", /cadere/), dice = T(tl, "en1", /dice/), fall2 = T(tl, "en1", /fall/, 1);
  const en2 = S(tl, "en2"), acc = T(tl, "en2", /accident/), coin = T(tl, "en2", /coincidence/);
  const en3 = S(tl, "en3"), en4 = S(tl, "en4"), falls = T(tl, "en4", /falls/), meet = T(tl, "en4", /meet/);
  const out = S(tl, "he1") - 0.5;
  const ety: { part: string; gloss: string }[] = d.etymology ?? [];
  const word = "CHANCE";
  // the letters tumble like dice on "how the dice fall", and land again
  const tumble = (i: number) => {
    const a = fall2 - 0.1 + i * 0.05, x = Math.max(0, t - a);
    if (t < a) return { y: 0, r: 0 };
    const bounce = Math.abs(Math.sin(x * 9)) * Math.exp(-x * 4);
    return { y: -120 * bounce, r: (random(`r${i}`) - 0.5) * 50 * Math.exp(-x * 3) };
  };
  const up = k(t, en2 - 0.2, 0.5); // CHANCE rises to make room for the family
  const mainO = (1 - 0.55 * k(t, en3 - 0.2, 0.4) * (1 - k(t, en4 - 0.1, 0.4))) * (1 - k(t, out, 0.3));
  const fam: { word: string; gloss: string }[] = d.fall_family ?? [];
  const famAt = [acc, coin];
  const ff = line(tl, "en3").false_friend;
  return (
    <>
      <Place x={w.x} y={w.y - 230 * up} z={w.z} opacity={mainO}>
        <div style={{ display: "flex", justifyContent: "center", fontFamily: FONT.display, fontWeight: 900, fontSize: 190 - 40 * up, letterSpacing: 12, whiteSpace: "nowrap" }}>
          {word.split("").map((ch, i) => {
            const { y, r } = tumble(i);
            return <span key={i} style={{ display: "inline-block", color: p.text, textShadow: glowText(p.grid, 1.3), transform: `translateY(${y}px) rotate(${r}deg)` }}>{ch}</span>;
          })}
        </div>
      </Place>
      {/* where it comes from: Old French, then Latin, stacked under the word */}
      {ety.map((e, i) => {
        const a = i === 0 ? french : cadere;
        return (
          <Place key={i} x={w.x} y={w.y + 190 + i * 150} z={w.z + 40} opacity={win(t, a - 0.15, en2 - 0.1, 0.3, 0.4)}>
            <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
              <span style={{ fontFamily: FONT.serif, fontStyle: "italic", fontSize: 66, color: i ? p.accent : p.cyan }}>{e.part}</span>
              <div style={{ ...mono(28, p.dim), marginTop: 2 }}>{e.gloss.toUpperCase()}</div>
            </div>
          </Place>
        );
      })}
      <Place x={w.x} y={w.y + 120} z={w.z + 40} opacity={win(t, cadere + 0.1, en2 - 0.1, 0.3, 0.4)}>
        <div style={{ ...mono(40, p.dim) }}>↓</div>
      </Place>
      {/* the same fall: acCIDent, coinCIDence */}
      {fam.map((f, i) => {
        const a = famAt[i], o = win(t, a - 0.1, en3 - 0.1, 0.3, 0.4);
        if (o <= 0) return null;
        const wd = f.word.replace("·", ""), j = wd.indexOf("CID");
        return (
          <Place key={f.word} x={w.x + (i ? 60 : -60)} y={w.y + 70 + i * 250} z={w.z + 120 - i * 40} opacity={o} scale={pop(t, a)}>
            <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
              <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 96, letterSpacing: 6, color: p.text, textShadow: glowText(p.grid, 0.8) }}>
                {wd.slice(0, j)}<span style={{ color: p.accent, textShadow: glowText(p.accent, 1) }}>CID</span>{wd.slice(j + 3)}
              </div>
              <div style={{ ...mono(28, p.cyan), marginTop: 2, opacity: k(t, a + 0.5) }}>{f.gloss.toUpperCase()}</div>
            </div>
          </Place>
        );
      })}
      {ff && (
        <Place x={w.x} y={w.y + 420} z={w.z + 100}>
          <FalseFriend ff={ff} t={t} p={p} show={en3 - 0.1} snap={T(tl, "en3", /false/)} explain={T(tl, "en3", /cancelli/)} out={en4 + 0.1} />
        </Place>
      )}
      {/* the turn: what falls, against what you meet */}
      <Place x={w.x} y={w.y + 230} z={w.z + 60} opacity={win(t, falls - 0.2, out, 0.3, 0.3)}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ ...mono(30, p.dim) }}>ENGLISH</div>
          <Big p={p} size={84}>WHAT FALLS</Big>
          <div style={{ height: 40 }} />
          <div style={{ ...mono(30, p.dim), opacity: k(t, meet - 0.3) }}>THE BIBLE</div>
          <div style={{ opacity: k(t, meet - 0.1, 0.25), transform: `scale(${pop(t, meet - 0.1) || 0.001})` }}><Big p={p} size={84} color={p.accent} glow={p.accent}>WHAT YOU MEET</Big></div>
        </div>
      </Place>
    </>
  );
};

// =============================================================== Hebrew 1: the stars
const StarsStation: React.FC<Ctx> = ({ tl, t, p, g }) => {
  const st = C.stars, s = S(tl, "he1"), e = E(tl, "he1");
  if (t < s - 1 || t > e + 1) return null;
  const maza = T(tl, "he1", /^mazzalot/), cons = T(tl, "he1", /constellations/), fate = T(tl, "he1", /^fate/);
  const later = T(tl, "he1", /later/);
  const o = win(t, s - 0.4, e + 0.2, 0.4, 0.4);
  const sweep = 0; // the stars stay: they are what people read for their fate
  // five constellations, drawn as linked stars, around the word
  const groups = Array.from({ length: 5 }).map((_, gi) => {
    const cx = [-560, 520, -420, 470, 20][gi], cy = [-560, -520, 260, 230, -760][gi];
    return Array.from({ length: 5 }).map((__, j) => ({ x: cx + (random(`cx${gi}${j}`) - 0.5) * 330, y: cy + (random(`cy${gi}${j}`) - 0.5) * 230 }));
  });
  const he = tl.design.hebrew_words?.[0];
  return (
    <>
      <Place x={st.x} y={st.y - 400} z={st.z} opacity={o * k(t, s, 0.3) * (1 - k(t, maza - 0.3, 0.4))}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <Big p={p} size={120}>MAZAL</Big>
          <div style={{ ...mono(32, p.cyan), marginTop: 6 }}>LUCK</div>
          <div style={{ display: "inline-block", marginTop: 14, padding: "8px 22px", borderRadius: 999, border: `2px solid ${WARN}`, ...mono(26, WARN), opacity: k(t, later, 0.3) }}>LATER HEBREW</div>
        </div>
      </Place>
      <Place x={st.x} y={st.y - 120} z={st.z + 40} opacity={o * k(t, maza - 0.3, 0.3)}>
        <Drawn run={g.mazzalot} t={t} at={maza - 0.2} p={p} scale={0.62} per={0.1} glow={p.accent}
          translit={`${(he?.translit ?? "mazzalot").toUpperCase()} · ${(he?.ref ?? "").toUpperCase()}`} gloss={(he?.gloss ?? "").toUpperCase()} glossAt={cons} />
      </Place>
      {/* the constellations people read */}
      <Place x={st.x} y={st.y} z={st.z - 300} opacity={o * k(t, cons - 0.2, 0.5) * (1 - sweep)} flat>
        <svg width={1600} height={1500} viewBox="-800 -950 1600 1500" style={{ overflow: "visible", transform: `translateX(${sweep * 900}px) rotate(${sweep * 12}deg)` }}>
          {groups.map((pts, gi) => {
            const dr = k(t, cons + gi * 0.15, 0.7);
            return (
              <g key={gi}>
                <polyline points={pts.map((q) => `${q.x},${q.y}`).join(" ")} fill="none" stroke={p.accent} strokeOpacity={0.6} strokeWidth={3} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - dr} />
                {pts.map((q, j) => <circle key={j} cx={q.x} cy={q.y} r={7 + (j % 2) * 4} fill={p.cyan} opacity={k(t, cons + gi * 0.15 + j * 0.05, 0.2)} style={{ filter: `drop-shadow(0 0 10px ${p.cyan})` }} />)}
              </g>
            );
          })}
        </svg>
      </Place>
      <Place x={st.x} y={st.y + 250} z={st.z + 60} opacity={o * k(t, fate - 0.3, 0.3)}>
        <div style={{ ...mono(34, p.accent), whiteSpace: "nowrap" }}>READ FOR FATE</div>
      </Place>
    </>
  );
};

// =============================================================== Hebrew 2: pega, from paga, to meet
const PegaStation: React.FC<Ctx> = ({ tl, t, p, g }) => {
  const pg = C.pega, s = S(tl, "he2"), e = E(tl, "he2");
  if (t < s - 1 || t > e + 1) return null;
  const first = T(tl, "he2", /first/), pega1 = T(tl, "he2", /^pega$/, 0), pega2 = T(tl, "he2", /^pega$/, 1), paga = T(tl, "he2", /^paga$/);
  const meet = T(tl, "he2", /^meet$/), chance = T(tl, "he2", /chance/), meets = T(tl, "he2", /meets/);
  const o = win(t, s - 0.3, e + 0.2, 0.3, 0.4);
  const he = tl.design.hebrew_words?.[1];
  const rootO = o * win(t, pega2 + 0.2, chance - 0.1, 0.3, 0.4);
  return (
    <>
      <Place x={pg.x} y={pg.y - 520} z={pg.z} opacity={o * k(t, first - 0.2, 0.3) * (1 - k(t, pega2, 0.4))}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ ...mono(28, p.cyan) }}>OUR FIRST VERSE · {(he?.ref ?? "").toUpperCase()}</div>
          <div style={{ fontFamily: FONT.serif, fontSize: 48, color: p.text, marginTop: 8 }}>time and <span style={{ color: p.accent, fontStyle: "italic" }}>pega</span> happen to them all</div>
        </div>
      </Place>
      <Place x={pg.x} y={pg.y - 230 - 120 * k(t, pega2, 0.5) * (1 - k(t, chance - 0.1, 0.5))} z={pg.z + 30} opacity={o * k(t, pega1 - 0.3, 0.3) * (1 - 0.6 * rootO)}>
        <Drawn run={g.pega} t={t} at={pega1 - 0.25} p={p} scale={0.6} per={0.12} glow={p.accent}
          translit={`${(he?.translit ?? "pega").toUpperCase()} · ${(he?.gloss ?? "").toUpperCase()}`} />
      </Place>
      <RootLetters run={g.pega_root} names={["PE", "GIMEL", "AYIN"]} t={t} at={paga - 0.3} o={rootO} p={p} at0={pg} dy={70} />
      <Place x={pg.x} y={pg.y + 300} z={pg.z + 60} opacity={rootO * k(t, meet - 0.2, 0.3)}>
        <div style={{ whiteSpace: "nowrap", textAlign: "center" }}>
          <span style={{ ...mono(30, p.dim) }}>PAGA · ROOT {he?.root_translit ?? ""} · </span>
          <span style={{ fontFamily: FONT.serif, fontStyle: "italic", fontSize: 52, color: p.text }}>“to meet”</span>
        </div>
      </Place>
      <Place x={pg.x} y={pg.y + 130} z={pg.z + 80}>
        <Roads t={t} at={meets} o={o * k(t, chance - 0.2, 0.4)} p={p} label="CHANCE IS WHAT MEETS YOU" />
      </Place>
    </>
  );
};

// =============================================================== Hebrew 3: miqreh, Ruth, and behold, Boaz
const MiqrehStation: React.FC<Ctx> = ({ tl, t, p, g }) => {
  const mq = C.miqreh, s = S(tl, "he3"), e = S(tl, "he5") - 0.6;
  if (t < s - 1 || t > e + 1) return null;
  const ruth = T(tl, "he3", /^ruth/), mik = T(tl, "he3", /^miqreh/), qara = T(tl, "he3", /^qarah/), meet = T(tl, "he3", /^meet$/), wfw = T(tl, "he3", /^twice/);
  const he4 = S(tl, "he4"), behold = T(tl, "he4", /behold/), boaz = T(tl, "he4", /boaz/);
  const he = tl.design.hebrew_words?.[2], br = tl.design.bridge;
  const o = win(t, s - 0.3, e + 0.3, 0.3, 0.4);
  const wordO = o * k(t, mik - 0.3, 0.3) * (1 - k(t, wfw - 0.3, 0.4));
  const rootO = o * win(t, qara - 0.3, wfw - 0.2, 0.3, 0.4);
  const tabO = o * win(t, wfw - 0.2, behold - 0.2, 0.4, 0.4);
  return (
    <>
      <Place x={mq.x} y={mq.y - 480} z={mq.z} opacity={o * win(t, ruth - 0.2, mik - 0.2, 0.3, 0.4)}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <Big p={p} size={90}>RUTH</Big>
          <div style={{ ...mono(30, p.cyan), marginTop: 6 }}>SHE HAPPENED TO COME</div>
        </div>
      </Place>
      <Place x={mq.x} y={mq.y - 250} z={mq.z + 30} opacity={wordO}>
        <Drawn run={g.miqreh} t={t} at={mik - 0.25} p={p} scale={0.6} per={0.12} glow={p.accent}
          translit={`${(he?.translit ?? "miqreh").toUpperCase()} · ${(he?.gloss ?? "").toUpperCase()}`} />
      </Place>
      <RootLetters run={g.miqreh_root} names={["QOF", "RESH", "HE"]} t={t} at={qara - 0.2} o={rootO} p={p} at0={mq} dy={70} />
      <Place x={mq.x} y={mq.y + 300} z={mq.z + 60} opacity={rootO * k(t, meet - 0.2, 0.3)}>
        <div style={{ whiteSpace: "nowrap", textAlign: "center" }}>
          <span style={{ ...mono(30, p.dim) }}>QARAH · ROOT {he?.root_translit ?? ""} · </span>
          <span style={{ fontFamily: FONT.serif, fontStyle: "italic", fontSize: 52, color: p.text }}>“to meet”</span>
        </div>
      </Place>
      {/* the root twice: the verb and its noun side by side in the verse */}
      {br?.ot && (
        <Place x={mq.x} y={mq.y - 120} z={mq.z + 80} opacity={tabO}>
          <Tablet lang="Hebrew" refText={br.ot.ref} text={br.ot.text} keys={["וַיִּקֶר", br.ot.key]} rtl p={p} hot={k(t, T(tl, "he3", /^happened$/, 1), 0.4)}
            gloss={br.ot.gloss} glossO={k(t, T(tl, "he3", /^her$/) - 0.1, 0.4)} />
        </Place>
      )}
      {/* and behold, Boaz */}
      <Place x={mq.x} y={mq.y - 200} z={mq.z + 60} opacity={o * k(t, behold - 0.35, 0.3)}>
        <Drawn run={g.behold} t={t} at={behold - 0.3} p={p} scale={0.5} per={0.09} glow={p.accent}
          translit="VEHINNEH BOAZ · RUTH 2:4" gloss="AND BEHOLD, BOAZ" glossAt={boaz} />
      </Place>
      <Place x={mq.x} y={mq.y - 520} z={mq.z + 40} opacity={o * k(t, he4 - 0.1, 0.3)}>
        <div style={{ ...mono(30, p.dim), whiteSpace: "nowrap" }}>THE NEXT WORDS</div>
      </Place>
    </>
  );
};

// =============================================================== Hebrew 4: the servant's prayer, and Rebekah
const WellStation: React.FC<Ctx> = ({ tl, t, p, g }) => {
  const wl = C.well, s = S(tl, "he5"), e = E(tl, "he5");
  if (t < s - 1 || t > e + 1) return null;
  const same = T(tl, "he5", /same/), make = T(tl, "he5", /make/), reb = T(tl, "he5", /rebekah/);
  const o = win(t, s - 0.3, e + 0.4, 0.3, 0.4);
  return (
    <>
      <Place x={wl.x} y={wl.y - 500} z={wl.z} opacity={o * k(t, s, 0.3)}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ ...mono(30, p.cyan) }}>ABRAHAM’S SERVANT PRAYS</div>
          <div style={{ ...mono(26, p.dim), marginTop: 6 }}>GENESIS 24:12</div>
        </div>
      </Place>
      <Place x={wl.x} y={wl.y - 220} z={wl.z + 30} opacity={o * k(t, same - 0.3, 0.3)}>
        <Drawn run={g.haqreh} t={t} at={same - 0.2} p={p} scale={0.55} per={0.1} glow={p.accent}
          translit="HAQREH NA · SAME ROOT, QARAH" gloss="MAKE IT HAPPEN FOR ME TODAY" glossAt={make} />
      </Place>
      <Place x={wl.x} y={wl.y + 170} z={wl.z + 80} opacity={o * k(t, reb - 0.1, 0.25)} scale={pop(t, reb - 0.1) || 0.001}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <Big p={p} size={110} color={p.accent} glow={p.accent}>REBEKAH</Big>
          <div style={{ ...mono(28, p.dim), marginTop: 6 }}>BEFORE HE HAD FINISHED · GENESIS 24:15</div>
        </div>
      </Place>
    </>
  );
};

// =============================================================== Greek 1: the Septuagint keeps the fall
const BridgeStation: React.FC<Ctx> = ({ tl, t, p, g }) => {
  const br = tl.design.bridge;
  const s = S(tl, "gr1"), e = E(tl, "gr1");
  if (!br || t < s - 1.2 || t > e + 1) return null;
  const go = T(tl, "gr1", /septuagint/), fell = T(tl, "gr1", /fell/), sym = T(tl, "gr1", /ptoma$/), symptom = T(tl, "gr1", /^symptom$/);
  const ot = C.ot, lx = C.lxx;
  const travel = k(t, go - 0.1, Math.max(0.6, fell - go));
  const dots = 26;
  return (
    <>
      <Place x={ot.x} y={ot.y} z={ot.z} opacity={win(t, s - 0.6, sym - 0.2, 0.4, 0.5)} ry={8}>
        <Tablet lang={br.ot.lang} refText={br.ot.ref} text={br.ot.text} keys={[br.ot.key]} rtl p={p} hot={1 - travel} width={820} />
      </Place>
      {Array.from({ length: dots }).map((_, i) => {
        const u = i / (dots - 1);
        const lit = k(travel, u - 0.04, 0.04);
        const x = ot.x + (lx.x - ot.x) * u, z = ot.z + (lx.z - ot.z) * u, y = ot.y + 60 - Math.sin(u * Math.PI) * 220;
        return (
          <Place key={i} x={x} y={y} z={z} opacity={win(t, go - 0.3, sym, 0.3, 0.5) * (0.25 + 0.75 * lit)}>
            <div style={{ width: 18, height: 18, borderRadius: 20, background: lit > 0.5 ? p.accent : p.cyan, boxShadow: `0 0 ${10 + 24 * lit}px ${lit > 0.5 ? p.accent : p.cyan}` }} />
          </Place>
        );
      })}
      <Place x={lx.x} y={lx.y + 120} z={lx.z} opacity={win(t, go, e + 0.6, 0.4, 0.5)} ry={-8}>
        <Tablet lang={br.lxx.lang} refText={br.lxx.ref} text={br.lxx.text} keys={["περιέπεσεν", br.lxx.key]} p={p} hot={k(t, fell, 0.4)} gloss={br.lxx.gloss} glossO={k(t, fell, 0.4)} note={br.lxx.note} width={820} />
      </Place>
      <Place x={lx.x} y={lx.y - 330} z={lx.z + 60} opacity={win(t, sym - 0.3, e + 0.6, 0.3, 0.5)}>
        <div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ ...mono(26, p.dim), marginBottom: 4 }}>1 SAMUEL 6:9 · SEPTUAGINT</div>
          <Drawn run={g.symptoma} t={t} at={sym - 0.25} p={p} scale={0.5} per={0.07} glow={p.accent} translit="SYMPTOMA · A FALLING TOGETHER" />
          <div style={{ opacity: k(t, symptom - 0.1, 0.25), transform: `scale(${pop(t, symptom - 0.1) || 0.001})`, marginTop: 6 }}>
            <Big p={p} size={72} color={p.accent} glow={p.accent}>→ SYMPTOM</Big>
          </div>
        </div>
      </Place>
    </>
  );
};

// =============================================================== Greek 2–4: Symmachus, Luke, and the link to kyrios
const SynkyriaStation: React.FC<Ctx> = ({ tl, t, p, g }) => {
  const sy = C.sym, sk = C.synk;
  const s = S(tl, "gr2"), e = E(tl, "gr4");
  if (t < s - 1 || t > e + 1) return null;
  const symm = T(tl, "gr2", /symmachus/), synk = T(tl, "gr2", /^synky/), luke = S(tl, "gr3") + 0.3;
  const gr4 = S(tl, "gr4"), syn = T(tl, "gr4", /^syn$/), withA = T(tl, "gr4", /^with$/), kyreo = T(tl, "gr4", /^kyreo/), upon = T(tl, "gr4", /upon/);
  const strongs = T(tl, "gr4", /^strongs/), base = T(tl, "gr4", /^base/), kyr = T(tl, "gr4", /^kyrios/), lord = T(tl, "gr4", /^lord/);
  const o1 = win(t, s - 0.3, luke - 0.2, 0.3, 0.5); // Symmachus' word, until the pull quote of Luke takes the top
  const o2 = win(t, gr4 - 0.4, e + 0.4, 0.3, 0.4);
  const link = easeOut(k(t, base - 0.2, 0.6));
  const piece = (txt: string, gl: string, a: number, ga: number, color = p.text) => (
    <div style={{ textAlign: "center", opacity: k(t, a - 0.1, 0.25), transform: `scale(${pop(t, a - 0.1) || 0.001})` }}>
      <div style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: 100, letterSpacing: 8, color, textShadow: glowText(color === p.text ? p.grid : color, 1) }}>{txt}</div>
      <div style={{ ...mono(30, p.cyan), marginTop: 2, opacity: k(t, ga - 0.1, 0.3) }}>{gl}</div>
    </div>
  );
  return (
    <>
      <Place x={sy.x} y={sy.y - 480} z={sy.z} opacity={o1 * k(t, symm - 0.2, 0.3)}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <Big p={p} size={84}>SYMMACHUS</Big>
          <div style={{ ...mono(28, p.dim), marginTop: 6 }}>A LATER GREEK TRANSLATION · 1 SAMUEL 6:9</div>
        </div>
      </Place>
      <Place x={sy.x} y={sy.y - 120} z={sy.z + 40} opacity={o1 * k(t, synk - 0.3, 0.3)}>
        <Drawn run={g.synkyria} t={t} at={synk - 0.25} p={p} scale={0.55} per={0.07} glow={p.accent} translit="SYNKYRIA · A CHANCE, A COINCIDENCE" />
      </Place>
      {/* syn + kyreo, and Strong's line from kyreo back to the base of kyrios */}
      <Place x={sk.x} y={sk.y - 330} z={sk.z} opacity={o2}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 40, whiteSpace: "nowrap" }}>
          {piece("SYN", "WITH", syn, withA)}
          <div style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: 100, color: p.dim, opacity: k(t, kyreo - 0.2, 0.3) }}>+</div>
          {piece("KYREO", "TO HAPPEN UPON", kyreo, upon, link > 0.5 ? p.accent : p.text)}
        </div>
      </Place>
      <Place x={sk.x + 150} y={sk.y - 80} z={sk.z + 40} opacity={o2 * k(t, base - 0.2, 0.3)}>
        <div style={{ width: 8, height: 170 * link, margin: "0 auto", background: `linear-gradient(${p.accent}, ${p.cyan})`, boxShadow: `0 0 18px ${p.accent}` }} />
      </Place>
      <Place x={sk.x + 150} y={sk.y + 110} z={sk.z + 60} opacity={o2 * k(t, kyr - 0.25, 0.3)}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap", transform: `scale(${pop(t, kyr - 0.2) || 0.001})` }}>
          <Big p={p} size={92} color={p.accent} glow={p.accent}>KYRIOS</Big>
          <div style={{ ...mono(32, p.cyan), marginTop: 4, opacity: k(t, lord - 0.1, 0.3) }}>LORD</div>
        </div>
      </Place>
      <Place x={sk.x} y={sk.y + 330} z={sk.z + 60} opacity={o2 * k(t, strongs - 0.2, 0.3)}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ ...mono(28, p.text) }}>STRONG’S G4795 → KYREO, “FROM THE BASE OF G2962”</div>
          <div style={{ ...mono(22, p.dim), marginTop: 10, opacity: k(t, kyr + 0.4, 0.4) }}>SOME LATER LEXICONS LEAVE KYREO UNLINKED</div>
        </div>
      </Place>
    </>
  );
};

// =============================================================== Greek 5–6: as the Lord wills, and James
const StoryStation: React.FC<Ctx> = ({ tl, t, p }) => {
  const ld = C.lord, s = S(tl, "gr5"), e = E(tl, "gr6");
  if (t < s - 1 || t > e + 1) return null;
  const link = T(tl, "gr5", /^link/), chance = T(tl, "gr5", /^chance/), lord = T(tl, "gr5", /^lord/), wills = T(tl, "gr5", /^wills/);
  const gr6 = S(tl, "gr6");
  const o = win(t, s - 0.3, e + 0.4, 0.3, 0.4);
  const top = o * k(t, link - 0.3, 0.3) * (1 - k(t, gr6 - 0.4, 0.4)); // makes room for James' pull quote
  return (
    <>
      <Place x={ld.x} y={ld.y - 470} z={ld.z} opacity={top}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ ...mono(30, p.dim) }}>READ THROUGH THE LINK</div>
          <div style={{ height: 18 }} />
          <div style={{ opacity: k(t, chance - 0.1, 0.25), transform: `scale(${pop(t, chance - 0.1) || 0.001})` }}>
            <Big p={p} size={110}>CHANCE</Big>
          </div>
        </div>
      </Place>
      <Place x={ld.x} y={ld.y + 40} z={ld.z + 40} opacity={o * k(t, lord - 0.4, 0.3)}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap", transform: `scale(${pop(t, lord - 0.3) || 0.001})` }}>
          <div style={{ ...mono(30, p.cyan) }}>IS WHAT HAPPENS</div>
          <Big p={p} size={92} color={p.accent} glow={p.accent}>AS THE LORD WILLS</Big>
        </div>
      </Place>
      <Beam x={ld.x} y={ld.y + 40} z={ld.z} t={t} at={wills} out={e + 0.4} p={p} />
    </>
  );
};

// =============================================================== The Everyday
const EverydayStation: React.FC<Ctx> = ({ tl, t, p }) => {
  const s = S(tl, "ev1"), e = E(tl, "ev3");
  if (t < s - 1.2 || t > e + 1.2) return null;
  const sp = C.split, lt = C.lot, rd = C.road, ev = tl.design.everyday ?? {};
  const h1 = T(tl, "ev1", /happened/, 0), passed = T(tl, "ev1", /passed/), ruth = T(tl, "ev1", /^ruth$/), h2 = T(tl, "ev1", /happened/, 1), work = T(tl, "ev1", /work/);
  const o1 = win(t, s - 0.4, E(tl, "ev1") + 0.4, 0.3, 0.4);
  const panel = (who: string, did: string, then: string, a: number, b: number, c: number, warm: boolean) => (
    <div style={{ width: 440, padding: "28px 20px", borderRadius: 22, background: "rgba(20,3,6,0.7)", border: `2px solid ${warm ? p.accent : p.dim}88`, textAlign: "center", opacity: k(t, a - 0.2, 0.3) }}>
      <div style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: 60, letterSpacing: 5, color: warm ? p.accent : p.text, textShadow: glowText(warm ? p.accent : p.grid, 0.6) }}>{who}</div>
      <div style={{ ...mono(30, p.cyan), marginTop: 14, opacity: k(t, b - 0.1, 0.3) }}>{did}</div>
      <div style={{ ...mono(38, warm ? p.text : p.dim), marginTop: 18, opacity: k(t, c - 0.1, 0.3) }}>→ {then}</div>
    </div>
  );
  // the lot falls into the lap
  const l = line(tl, "ev2"), cast = T(tl, "ev2", /cast/), o2 = win(t, l.start - 0.3, l.end + 0.3, 0.3, 0.4);
  const stars = T(tl, "ev3", /stars/), meets = T(tl, "ev3", /meets/), road = T(tl, "ev3", /road/), meeting = T(tl, "ev3", /meeting/);
  const o3 = win(t, S(tl, "ev3") - 0.3, e + 0.3, 0.3, 0.4);
  return (
    <>
      <Place x={sp.x} y={sp.y - 220} z={sp.z} opacity={o1}>
        <div style={{ display: "flex", gap: 60 }}>
          {panel("THE PRIEST", "HAPPENED DOWN A ROAD", "PASSED BY", s, h1, passed, false)}
          {panel("RUTH", "HAPPENED INTO A FIELD", "WENT TO WORK", ruth, h2, work, true)}
        </div>
      </Place>
      <Place x={lt.x} y={lt.y - 330} z={lt.z} opacity={o2}>
        <div style={{ width: 920, textAlign: "center", padding: "30px 36px", borderRadius: 26, background: "rgba(20,3,6,0.72)", border: `2px solid ${p.accent}66` }}>
          <div style={{ ...mono(28, p.cyan), marginBottom: 14 }}>{(l.quote?.ref ?? ev.ref ?? "").toUpperCase()}{l.quote?.translation ? ` · ${l.quote.translation}` : ""}</div>
          <div style={{ fontFamily: FONT.serif, fontSize: 60, lineHeight: 1.3, color: p.text }}>
            {l.words.map((w, i) => {
              const ow = k(t, w.s - 0.06, 0.14), hot = /lord/i.test(w.w);
              return <span key={i} style={{ display: "inline-block", marginRight: 16, opacity: ow, transform: `translateY(${(1 - ow) * 14}px)`, color: hot ? p.accent : undefined, textShadow: hot ? glowText(p.accent, 0.7) : `0 0 18px ${p.grid}55` }}>{w.w}</span>;
            })}
          </div>
        </div>
      </Place>
      {/* stones falling into a lap */}
      <Place x={lt.x} y={lt.y + 200} z={lt.z + 60} opacity={o2}>
        <svg width={800} height={360} viewBox="-400 -300 800 360" style={{ overflow: "visible", display: "block" }}>
          <path d="M -360 0 Q 0 120 360 0" fill="none" stroke={p.accent} strokeWidth={6} strokeOpacity={0.7} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - k(t, l.start, 0.6)} />
          {Array.from({ length: 9 }).map((_, i) => {
            const a = cast + i * 0.16, x = (random(`lx${i}`) - 0.5) * 520, land = 40 - Math.abs(x) * 0.12 - 18;
            const f = k(t, a, 0.45), y = -300 + (land + 300) * f * f;
            const b = t > a + 0.45 ? Math.abs(Math.sin((t - a - 0.45) * 12)) * 26 * Math.exp(-(t - a - 0.45) * 6) : 0;
            return <rect key={i} x={x - 16} y={y - b - 16} width={32} height={28} rx={9} fill={i % 3 ? p.cyan : p.accent} opacity={k(t, a - 0.05, 0.1)} transform={`rotate(${(random(`lr${i}`) - 0.5) * 60 * (1 - f * 0.6)} ${x} ${y - b})`} style={{ filter: `drop-shadow(0 0 8px ${p.accent})` }} />;
          })}
        </svg>
      </Place>
      {/* not read in the stars: what meets you on the road */}
      <Place x={rd.x} y={rd.y - 420} z={rd.z} opacity={o3}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ opacity: k(t, stars - 0.4, 0.3) }}><Crossed t={t} at={stars} p={p} size={70}>{ev.crossed ?? "LUCK"}</Crossed></div>
          {(ev.lines ?? []).map((s2: string, i: number) => {
            const a = i === 0 ? meets : road;
            return <div key={i} style={{ opacity: k(t, a - 0.1, 0.25), transform: `scale(${pop(t, a - 0.1) || 0.001})` }}><Big p={p} size={88} glow={p.accent}>{s2}</Big></div>;
          })}
        </div>
      </Place>
      <Place x={rd.x} y={rd.y + 130} z={rd.z + 60}>
        <Roads t={t} at={meeting} o={o3 * k(t, road, 0.5)} p={p} />
      </Place>
    </>
  );
};

// =============================================================== The game: Redeemer
const ForgeStation: React.FC<Ctx> = ({ tl, t, p }) => {
  const tw = C.tower;
  const s = S(tl, "gm1");
  if (t < s - 1.5) return null;
  const card = T(tl, "gm1", /^redeemer$/, 1), four = T(tl, "gm1", /four/), sheol = T(tl, "gm1", /sheol/), find = S(tl, "gm2");
  const back = tl.card.back_src;
  const shrink = k(t, find, 0.6);
  return (
    <>
      {/* the Tower: a stack of card backs */}
      {Array.from({ length: 12 }).map((_, i) => (
        <Place key={`s${i}`} x={tw.x - 360} y={tw.y + 330 - i * 14} z={tw.z - 120} rx={75} opacity={k(t, s - 0.5, 0.5)}>
          <CardBack w={190} p={p} src={back} asp={tl.card.back_asp} />
        </Place>
      ))}
      <Place x={tw.x - 360} y={tw.y + 140} z={tw.z - 120} opacity={k(t, s - 0.3, 0.5) * (1 - shrink)}>
        <div style={{ ...mono(36, p.dim) }}>THE TOWER</div>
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
      {/* up to four cards come back up out of Sheol */}
      {Array.from({ length: 4 }).map((_, i) => {
        const a = four + i * 0.14;
        const u = easeOut(k(t, a, 0.7));
        if (u <= 0) return null;
        const x = tw.x + 360 + u * ((i - 1.5) * 150 - 360);
        const y = tw.y + 340 - u * 640;
        return (
          <Place key={`r${i}`} x={x} y={y} z={tw.z + 180 + i * 8} rz={(i - 1.5) * 9 * u} opacity={u * (1 - k(t, find, 0.5))}>
            <CardBack w={140} p={p} glow={u} src={back} asp={tl.card.back_asp} />
          </Place>
        );
      })}
    </>
  );
};

export const ChanceStations: React.FC<Ctx> = (ctx) => (
  <>
    <WordStation {...ctx} />
    <StarsStation {...ctx} />
    <PegaStation {...ctx} />
    <MiqrehStation {...ctx} />
    <WellStation {...ctx} />
    <BridgeStation {...ctx} />
    <SynkyriaStation {...ctx} />
    <StoryStation {...ctx} />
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

export function chanceCameraKeys(tl: Timeline) {
  const Tm = (id: string, re?: RegExp, n = 0) => at(tl, id, re, n);
  const St = (id: string) => S(tl, id), En = (id: string) => E(tl, id);
  const warp = tl.warp, v = AT.verse;
  const { word: w, stars: st, pega: pg, miqreh: mq, well: wl, ot, lxx, sym, synk, lord, split, lot, road, tower: tw } = C;
  /** dive from one station to the next: lift up over the words (so the camera never flies through them), then speed down into the next */
  const dive = (t0: number, t1: number, from: V, to: V, rz = -10): Shot[] => [
    { t: t0, ease: "soft", pos: front(from, P + 300), look: pt(from), rz: 0 },
    { t: t0 + (t1 - t0) * 0.4, ease: "inOut", pos: [from.x + (to.x - from.x) * 0.2, from.y - 1000, from.z + 300], look: [to.x, to.y - 400, to.z], rz: rz * 0.5 },
    { t: t1, ease: "out", pos: front(to, P + 650), look: pt(to), rz: rz * 0.15 },
  ];
  const shots: Shot[] = [
    // 1. Cold open: Ecclesiastes typed into the void, then Luke; slow push with a little drift.
    { t: 0, pos: front(v, P + 260, -50, 20), look: pt(v), rz: 2 },
    { t: En("ask"), ease: "soft", pos: front(v, P + 180, 30, 10), look: pt(v), rz: -1 },
    { t: Tm("verse", /priest/), ease: "soft", pos: front(v, P + 200, 0, 40), look: pt(v, 40), rz: 0 },
    // 2. The title card: rise as the sun comes up; the emblem and wordmark come in (TitleCard.tsx).
    { t: Tm("intro", /now/), ease: "inOut", pos: [0, -400, 1500], look: [0, -360, -1300] },
    { t: Tm("intro", /hypertext/), ease: "soft", pos: [0, -410, 1560], look: [0, -380, -1300], rz: -0.6 },
    { t: warp.start, ease: "soft", pos: [0, -420, 1380], look: [0, -410, -1300], rz: 0.4 },
    // 3. The jump: through the emblem and the gates, rolling, arriving at CHANCE.
    { t: (warp.start + warp.end) / 2, ease: "expoIn", pos: [0, -340, -3500], look: [0, -330, -9000], rz: 28 },
    { t: warp.end, ease: "expoOut", pos: front(w, P + 300), look: pt(w), rz: 0 },
    // 4. English: Old French and Latin stack under the word; the letters tumble like dice.
    { t: Tm("en1", /french/), ease: "soft", pos: front(w, P + 300, -80, 160), look: pt(w, 160), rz: -1 },
    { t: Tm("en1", /dice/), ease: "soft", pos: front(w, P + 240, 80, 60), look: pt(w, 60), rz: 1.5 },
    // 5. acCIDent, coinCIDence
    { t: Tm("en2", /accident/), ease: "inOut", pos: front(w, P + 360, -60, 0), look: pt(w), rz: -1 },
    { t: En("en2"), ease: "soft", pos: front(w, P + 400, 60, 40), look: pt(w, 40), rz: 1 },
    // 6. The false friend: down to CHANCELLOR and the broken link.
    { t: Tm("en3", /false/), ease: "inOut", pos: front(w, P + 420, 0, 300), look: [w.x, w.y + 300, w.z + 100], rz: 0 },
    { t: En("en3"), ease: "soft", pos: front(w, P + 340, 50, 310), look: [w.x, w.y + 310, w.z + 100], rz: 1 },
    // 7. The turn: what falls, what you meet; hold on it.
    { t: Tm("en4", /falls/), ease: "inOut", pos: front(w, P + 300, 0, 120), look: pt(w, 120) },
    { t: Tm("en4", /meet/), ease: "soft", pos: front(w, P + 230, 0, 160), look: pt(w, 160) },
    ...dive(St("he1") - 0.75, St("he1") + 0.45, w, st, -12),
    // 8. Mazal, mazzalot, the constellations swept away.
    { t: Tm("he1", /^mazzalot/), ease: "soft", pos: front(st, P + 420, 0, -80), look: pt(st, -80), rz: 0 },
    { t: Tm("he1", /constellations/), ease: "inOut", pos: front(st, P + 900, -100, -120), look: pt(st, -120), rz: -2 },
    { t: Tm("he1", /^fate/), ease: "soft", pos: front(st, P + 700, 120, -60), look: pt(st, -60), rz: 2 },
    ...dive(En("he1") - 0.1, St("he2") + 0.4, st, pg, 8),
    // 9. Pega: the verse, the word, its root, and two roads meeting.
    { t: Tm("he2", /^pega$/, 0), ease: "soft", pos: front(pg, P + 360, 0, -200), look: pt(pg, -200) },
    { t: Tm("he2", /^paga$/), ease: "inOut", pos: front(pg, P + 360, -40, 0), look: pt(pg), rz: -1 },
    { t: Tm("he2", /meets/), ease: "soft", pos: front(pg, P + 320, 40, 60), look: pt(pg, 60), rz: 1 },
    ...dive(En("he2") - 0.1, St("he3") + 0.4, pg, mq, -8),
    // 10. Ruth: miqreh, its root, the verse word for word, then behold, Boaz.
    { t: Tm("he3", /^miqreh/), ease: "soft", pos: front(mq, P + 360, 0, -150), look: pt(mq, -150) },
    { t: Tm("he3", /^qarah/), ease: "inOut", pos: front(mq, P + 380, 30, 0), look: pt(mq), rz: 1 },
    { t: Tm("he3", /^twice/), ease: "inOut", pos: front(mq, P + 120, 0, -120), look: pt(mq, -120), rz: 0 },
    { t: Tm("he4", /behold/), ease: "soft", pos: front(mq, P + 300, -30, -180), look: pt(mq, -180), rz: -1 },
    { t: En("he4") - 0.3, ease: "soft", pos: front(mq, P + 260, 20, -180), look: pt(mq, -180), rz: 0 },
    // 11. The servant at the well, and Rebekah.
    ...dive(En("he4") + 0.3, St("he5") + 0.5, mq, wl, 6),
    { t: Tm("he5", /same/), ease: "soft", pos: front(wl, P + 400, 0, -150), look: pt(wl, -150) },
    { t: Tm("he5", /rebekah/), ease: "inOut", pos: front(wl, P + 400, 40, -20), look: pt(wl, -20), rz: 1 },
    // 12. The Septuagint: from the Hebrew page along the bridge to the Greek page; symptom.
    ...dive(En("he5") - 0.2, St("gr1") + 0.1, wl, ot, -6),
    { t: Tm("gr1", /keeps/), ease: "soft", pos: front(ot, P + 260, 320, -60), look: [ot.x + 160, ot.y, ot.z - 300] },
    { t: Tm("gr1", /fell/), ease: "inOut", pos: front(lxx, P + 300, -240, 80), look: pt(lxx, 80), rz: -2 },
    { t: Tm("gr1", /ptoma$/), ease: "inOut", pos: front(lxx, P + 380, -60, -140), look: pt(lxx, -140), rz: 0 },
    ...dive(En("gr1") + 0.1, Tm("gr2", /symmachus/) - 0.3, lxx, sym, -4),
    // 13. Symmachus' word; it is Luke's word too (the pull quote takes the top of the frame).
    { t: Tm("gr2", /symmachus/), ease: "inOut", pos: front(sym, P + 420, -40, -200), look: pt(sym, -200), rz: -1 },
    { t: Tm("gr3", /^luke/), ease: "soft", pos: front(sym, P + 700, 40, -300), look: pt(sym, -300), rz: 1 },
    { t: Tm("gr3", /priest/), ease: "soft", pos: front(sym, P + 760, 0, -300), look: pt(sym, -300) },
    ...dive(En("gr3") + 0.05, St("gr4") + 0.6, sym, synk, 4),
    // 14. syn + kyreo, then Strong's line from kyreo to the base of kyrios.
    { t: Tm("gr4", /^with$/), ease: "soft", pos: front(synk, P + 380, 60, -160), look: pt(synk, -160), rz: 2 },
    { t: Tm("gr4", /^strongs/), ease: "soft", pos: front(synk, P + 560, 0, -60), look: pt(synk, -60) },
    { t: Tm("gr4", /^kyrios/), ease: "inOut", pos: front(synk, P + 620, 40, -20), look: pt(synk, -20), rz: -1 },
    ...dive(En("gr4") - 0.1, St("gr5") + 0.4, synk, lord, 6),
    // 15. Chance, as the Lord wills, in a beam of light; James' pull quote takes the top while the camera holds.
    { t: Tm("gr5", /^chance/), ease: "soft", pos: front(lord, P + 380, 0, -260), look: pt(lord, -260) },
    { t: Tm("gr5", /^lord/), ease: "inOut", pos: front(lord, P + 360, 0, -100), look: pt(lord, -100), rz: 0 },
    { t: St("gr6"), ease: "soft", pos: front(lord, P + 420, 0, -60), look: pt(lord, -60) },
    { t: En("gr6"), ease: "soft", pos: front(lord, P + 460, 0, -60), look: pt(lord, -60) },
    // 16. The Everyday, at dawn: the priest and Ruth side by side; the lot; the road.
    ...dive(En("gr6") + 0.05, St("ev1") + 0.35, lord, split, -5),
    { t: Tm("ev1", /happened/), ease: "soft", pos: front(split, P + 260, 0, -200), look: pt(split, -200) },
    { t: Tm("ev1", /^ruth$/), ease: "soft", pos: front(split, P + 220, 0, -200), look: pt(split, -200) },
    ...dive(En("ev1") - 0.2, St("ev2") + 0.7, split, lot, 0),
    { t: Tm("ev2", /lap/), ease: "soft", pos: front(lot, P + 200, 0, -150), look: pt(lot, -150), rz: 0 },
    ...dive(En("ev2") - 0.2, St("ev3") + 0.7, lot, road, 0),
    { t: Tm("ev3", /stars/), ease: "soft", pos: front(road, P + 440, 0, -200), look: pt(road, -200), rz: -1 },
    { t: En("ev3"), ease: "soft", pos: front(road, P + 380, 0, -150), look: pt(road, -150) },
    { t: (En("ev3") + Tm("gm1", /^redeemer$/, 1)) / 2, ease: "inOut", pos: [0, -1300, road.z + 300], look: [tw.x, tw.y - 200, tw.z], rz: 0 },
    // 17. The game: past the road to the Tower; the Redeemer card; four cards back from Sheol.
    { t: Tm("gm1", /^redeemer$/, 1), ease: "inOut", pos: [tw.x + 300, -300, tw.z + 2000], look: [tw.x, tw.y, tw.z] },
    { t: Tm("gm1", /four/), ease: "soft", pos: [tw.x - 120, -240, tw.z + 1750], look: [tw.x, tw.y - 20, tw.z] },
    { t: Tm("gm2", /find/), ease: "inOut", pos: [tw.x, -180, tw.z + 1350], look: [tw.x, -180, tw.z] },
    { t: tl.duration, ease: "soft", pos: [tw.x, -180, tw.z + 1290], look: [tw.x, -180, tw.z] },
  ];
  return resolveKeys(shots.sort((a, b) => a.t - b.t).map(key));
}

/** Ring gates: the warp tunnel, then a tunnel behind CHANCE that the camera flies through to the stars. */
export function chanceGates(tl: Timeline, accent: string, cyan: string, grid: string): Gate[] {
  const out: Gate[] = [];
  for (let i = 0; i < 6; i++) out.push({ x: 0, y: -340, z: -1900 - i * 900, r: 520 - i * 10, color: i % 2 ? cyan : grid, opacity: 1, sides: 0 });
  // only where the gap between stations is long enough that the rings sit behind one station and behind the camera at the next
  for (let i = 0; i < 4; i++) out.push({ x: 0, y: -330, z: C.word.z - 2800 - i * 760, r: 600, color: i % 2 ? accent : cyan, opacity: 0.8, sides: 6, spin: i * 0.18 });
  return out;
}

/** Sound cues that belong to the picture (the build makes the files). */
export function chanceSfx(tl: Timeline) {
  const Tm = (id: string, re?: RegExp, n = 0) => at(tl, id, re, n);
  const St = (id: string) => S(tl, id);
  const cues: { src: string; at: number; gain: number }[] = [{ src: "sting.wav", at: 0, gain: 0.3 }];
  for (const id of ["ask", "verse"]) for (const wd of line(tl, id).words) {
    const c = wd.w.toLowerCase().replace(/[^a-z]/g, "");
    if (c === tl.verse.highlight.toLowerCase()) cues.push({ src: id === "verse" ? "crush.wav" : "pop.wav", at: wd.s, gain: id === "verse" ? 0.6 : 0.35 });
    else if (["race", "battle", "priest", "passed"].includes(c)) cues.push({ src: "pop.wav", at: wd.s, gain: 0.22 });
  }
  cues.push({ src: "whoosh.wav", at: tl.warp.start - 0.2, gain: 0.75 });
  cues.push({ src: "pop.wav", at: Tm("en1", /french/), gain: 0.28 });
  cues.push({ src: "pop.wav", at: Tm("en1", /cadere/), gain: 0.28 });
  for (let i = 0; i < 3; i++) cues.push({ src: "pop.wav", at: Tm("en1", /fall/, 1) + 0.1 + i * 0.12, gain: 0.2 });
  for (const re of [/accident/, /coincidence/]) cues.push({ src: "pop.wav", at: Tm("en2", re), gain: 0.25 });
  cues.push({ src: "crush.wav", at: Tm("en3", /false/), gain: 0.35 });
  cues.push({ src: "pop.wav", at: Tm("en4", /meet/), gain: 0.3 });
  for (const [a, b] of [["en4", "he1"], ["he1", "he2"], ["he2", "he3"], ["gr4", "gr5"], ["gr6", "ev1"]]) cues.push({ src: "whoosh.wav", at: E(tl, a) - 0.1, gain: 0.4 });
  cues.push({ src: "pop.wav", at: Tm("he1", /^fate/), gain: 0.28 });
  for (let i = 0; i < 3; i++) cues.push({ src: "pop.wav", at: Tm("he2", /^paga$/) - 0.3 + i * 0.18, gain: 0.24 });
  cues.push({ src: "crush.wav", at: Tm("he2", /meets/), gain: 0.3 });
  for (let i = 0; i < 3; i++) cues.push({ src: "pop.wav", at: Tm("he3", /^qarah/) - 0.2 + i * 0.18, gain: 0.24 });
  cues.push({ src: "pop.wav", at: Tm("he4", /behold/), gain: 0.35 });
  cues.push({ src: "pop.wav", at: Tm("he5", /rebekah/), gain: 0.35 });
  cues.push({ src: "whoosh.wav", at: St("gr1") - 0.2, gain: 0.4 });
  cues.push({ src: "pop.wav", at: Tm("gr1", /^symptom$/), gain: 0.3 });
  cues.push({ src: "pop.wav", at: Tm("gr4", /^kyrios/), gain: 0.3 });
  cues.push({ src: "pop.wav", at: Tm("gr5", /^lord/), gain: 0.32 });
  for (let i = 0; i < 9; i++) cues.push({ src: "pop.wav", at: Tm("ev2", /cast/) + i * 0.16 + 0.45, gain: 0.12 });
  cues.push({ src: "whoosh.wav", at: St("gm1") - 0.4, gain: 0.45 });
  for (const s of tl.segments.slice(1)) cues.push({ src: "pop.wav", at: s.start, gain: 0.2 });
  return cues;
}

/** The sun rises on the intro; the stars stay out through the Hebrew; dawn and the field floor come with the Everyday. */
export function chanceSky(tl: Timeline, t: number) {
  const intro = Math.min(interpolate(t, [S(tl, "intro") - 0.3, S(tl, "intro") + 0.5], [0, 1], clamp), interpolate(t, [tl.warp.end - 0.2, tl.warp.end + 0.2], [1, 0], clamp));
  const dawn = interpolate(t, [S(tl, "ev1") - 0.8, S(tl, "ev1") + 0.6], [0, 1], clamp);
  return { sun: Math.max(intro, dawn), floor: Math.max(intro * 0.9, dawn), dawn };
}

export type { Line };

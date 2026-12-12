/**
 * The stations: what stands at each place in the world, and when it moves.
 * Every timing comes from the narrator's words (at / line / end), so a new take re-times everything.
 * The words come from the episode spec (card, verse, design, script); the layout is the template.
 */
import React from "react";
import { Img, random, staticFile } from "remotion";
import { FalseFriend } from "../components/FalseFriend";
import { FLOOR } from "../engine/Backdrop";
import { DrawnWord, glowText, Letter, type Run } from "../engine/Glyphs";
import { Place } from "../engine/Stage";
import { FONT } from "../fonts";
import { CardFace } from "../components/CardFace";
import type { Palette } from "../theme";
import type { Line, Timeline } from "../types";
import { at, AT, end, line } from "./storyboard";

export type Ctx = { tl: Timeline; t: number; p: Palette; g: Record<string, Run> };

// ---- small timing helpers
const k = (t: number, a: number, d = 0.35) => Math.max(0, Math.min(1, (t - a) / d));
const win = (t: number, a: number, b: number, fi = 0.35, fo = 0.35) => k(t, a, fi) * (1 - k(t, b, fo));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const pop = (t: number, a: number) => { const x = k(t, a, 0.3); return x === 0 ? 0 : 1 + 0.18 * Math.sin(x * Math.PI) * (1 - x) + (easeOut(x) - 1) * 0.3; };

const mono = (size: number, color: string, extra: React.CSSProperties = {}): React.CSSProperties => ({ fontFamily: FONT.mono, fontWeight: 700, fontSize: size, letterSpacing: size * 0.14, color, ...extra });
const Label: React.FC<{ children: React.ReactNode; color: string; size?: number; o?: number }> = ({ children, color, size = 30, o = 1 }) => (
  <div style={{ ...mono(size, color), opacity: o, whiteSpace: "nowrap", textAlign: "center" }}>{children}</div>
);

/** A verse whose words appear as they are spoken; the highlight word flares. */
const SpokenVerse: React.FC<{ l: Line; t: number; p: Palette; size: number; width: number; highlight?: string; color?: string }> = ({ l, t, p, size, width, highlight, color }) => (
  <div style={{ width, textAlign: "center", fontFamily: FONT.serif, fontSize: size, lineHeight: 1.32, color: color ?? p.text }}>
    {l.words.map((w, i) => {
      const o = k(t, w.s - 0.06, 0.14);
      const hot = highlight && w.w.toLowerCase().replace(/[^a-z]/g, "") === highlight.toLowerCase();
      const flare = hot ? k(t, w.s, 0.25) : 0;
      return (
        <span key={i} style={{
          display: "inline-block", marginRight: size * 0.26, opacity: o, transform: `translateY(${(1 - o) * 14}px) scale(${hot ? 1 + 0.12 * flare : 1})`,
          color: hot ? p.accent : undefined, fontWeight: hot ? 600 : 400, textShadow: hot ? glowText(p.accent, 0.7 + flare) : `0 0 18px ${p.grid}55`,
        }}>{w.w}</span>
      );
    })}
  </div>
);

// =============================================================== 1. The Text
export const VerseStation: React.FC<Ctx> = ({ tl, t, p }) => {
  const v = AT.verse;
  const ask = line(tl, "ask"), ans = line(tl, "verse");
  const gone = tl.warp.start - 0.1;
  const o = 1 - k(t, at(tl, "intro", /now/), 0.8);
  if (t > gone + 1) return null;
  const tr = tl.verse.translation ? ` · ${tl.verse.translation}` : "";
  return (
    <>
      <Place x={v.x} y={v.y - 330} z={v.z} opacity={o}>
        <div style={{ textAlign: "center" }}>
          <Label color={p.cyan} o={k(t, ask.start - 0.3)}>{(tl.verse.ask?.ref ?? "").toUpperCase()}{tr}</Label>
          <div style={{ height: 18 }} />
          <SpokenVerse l={ask} t={t} p={p} size={72} width={1000} highlight={tl.verse.highlight} color={p.dim} />
        </div>
      </Place>
      <Place x={v.x} y={v.y + 230} z={v.z + 40} opacity={o}>
        <div style={{ textAlign: "center" }}>
          <Label color={p.accent} o={k(t, ans.start - 0.2)}>{tl.verse.ref.toUpperCase()}{tr}</Label>
          <div style={{ height: 18 }} />
          <SpokenVerse l={ans} t={t} p={p} size={90} width={1040} highlight={tl.verse.highlight} />
        </div>
      </Place>
    </>
  );
};

export const TitleStation: React.FC<Ctx> = ({ tl, t, p }) => {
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

// =============================================================== 2. The Word
export const WordStation: React.FC<Ctx> = ({ tl, t, p }) => {
  const w = AT.word, d = tl.design;
  const he1 = line(tl, "he1").start;
  if (t < tl.warp.start || t > he1 + 0.5) return null;
  const word = tl.card.word.toUpperCase();
  const ety: { part: string; gloss: string }[] = d.etymology ?? [];
  const splitAt = at(tl, "en1", /wise/), domAt = at(tl, "en1", /dom/), rejoin = at(tl, "en4", /wisdom/);
  const split = k(t, splitAt, 0.5) * (1 - k(t, rejoin, 0.5));
  const focusDom = k(t, line(tl, "en2").start, 0.4) * (1 - k(t, rejoin, 0.4));
  const cut = ety.length === 2 ? word.length - 3 : word.length; // WIS | DOM
  const parts = [word.slice(0, cut), word.slice(cut)];
  const fam: string[] = d.suffix_family ?? [];
  const famPos = [[-320, -380, 260], [320, -330, 120], [-300, 330, 220], [310, 360, 60], [0, -520, -120]];
  const famAt = (s: string) => at(tl, "en2", new RegExp(`^${s.toLowerCase()}`));
  const ffLine = line(tl, "en3");
  const famOut = at(tl, "en3", /domain/) - 0.1;
  return (
    <>
      <Place x={w.x} y={w.y} z={w.z} opacity={1 - k(t, at(tl, "en5", /where/) + 0.3, 0.4)}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 150 * split, fontFamily: FONT.display, fontWeight: 900, fontSize: 176, letterSpacing: 10, whiteSpace: "nowrap" }}>
          {parts.map((s, i) => {
            const isDom = i === 1;
            const o = isDom ? 1 : 1 - 0.65 * focusDom;
            const c = isDom && focusDom > 0 ? p.accent : p.text;
            const lab = ety[i];
            const labAt = i === 0 ? splitAt : domAt;
            return (
              <div key={i} style={{ textAlign: "center", opacity: o }}>
                <div style={{ color: c, textShadow: glowText(isDom && focusDom > 0 ? p.accent : p.grid, 1.3) }}>{s}</div>
                {lab && (
                  <div style={{ opacity: k(t, labAt, 0.3) * split, marginTop: 6 }}>
                    <div style={{ fontFamily: FONT.serif, fontStyle: "italic", fontSize: 58, letterSpacing: 2, color: p.cyan, fontWeight: 400 }}>{lab.part}</div>
                    <div style={{ ...mono(28, p.dim), marginTop: 4, opacity: i === 1 ? k(t, at(tl, "en2", /judgment/), 0.3) : 1 }}>{lab.gloss.toUpperCase()}</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Place>
      {fam.filter((f) => f !== word).slice(0, famPos.length).map((f, i) => {
        const a = famAt(f);
        const o = k(t, a - 0.05, 0.25) * (1 - k(t, famOut, 0.35));
        if (o <= 0) return null;
        const [dx, dy, dz] = famPos[i];
        const j = f.indexOf("DOM");
        return (
          <Place key={f} x={w.x + dx} y={w.y + dy} z={w.z + dz} opacity={o} scale={pop(t, a)} ry={-dx * 0.03}>
            <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 84, letterSpacing: 6, color: p.text, whiteSpace: "nowrap", textShadow: glowText(p.grid, 0.8) }}>
              {j >= 0 ? <>{f.slice(0, j)}<span style={{ color: p.accent, textShadow: glowText(p.accent, 0.8) }}>DOM</span>{f.slice(j + 3)}</> : <span style={{ color: p.accent, textShadow: glowText(p.accent, 0.8) }}>{f}</span>}
            </div>
          </Place>
        );
      })}
      {ffLine.false_friend && (
        <Place x={w.x} y={w.y + 420} z={w.z + 100}>
          <FalseFriend ff={ffLine.false_friend} t={t} p={p} show={ffLine.start - 0.1} snap={at(tl, "en3", /false/)} explain={at(tl, "en3", /latin/)} out={line(tl, "en4").start + 0.1} />
        </Place>
      )}
      <Swarm tl={tl} t={t} p={p} g={{}} />
    </>
  );
};

/** Job's question, "where does wisdom come from": a storm of small words the camera dives through. */
const Swarm: React.FC<Ctx> = ({ tl, t, p }) => {
  const words: string[] = tl.design.swarm ?? [];
  const a = at(tl, "en5", /where/) - 0.4, b = line(tl, "he1").start + 0.3;
  if (t < a || t > b + 0.4) return null;
  const z0 = AT.word.z - 900, z1 = AT.hebrew.z + 2600;
  const n = 34;
  return (
    <>
      {Array.from({ length: n }).map((_, i) => {
        const wd = words[i % Math.max(1, words.length)] ?? "";
        const x = (random(`sx${i}`) - 0.5) * 1500, y = AT.word.y + (random(`sy${i}`) - 0.5) * 1300;
        const z = z0 + (z1 - z0) * (i / n);
        return (
          <Place key={i} x={x} y={y} z={z} opacity={win(t, a + i * 0.012, b, 0.3, 0.3) * 0.85} ry={(random(`sr${i}`) - 0.5) * 50} far={6000}>
            <div style={{ ...mono(46 + random(`ss${i}`) * 40, i % 3 ? p.dim : p.cyan), whiteSpace: "nowrap" }}>{wd}</div>
          </Place>
        );
      })}
    </>
  );
};

// =============================================================== 3. Hebrew and Aramaic
export const HebrewStation: React.FC<Ctx> = ({ tl, t, p, g }) => {
  const h = AT.hebrew, c = tl.card, d = tl.design;
  const s1 = line(tl, "he1").start, e4 = end(tl, "he4");
  if (t < s1 - 1 || t > e4 + 1 || !g.hebrew) return null;
  const drawAt = at(tl, "he1", /chokmah/) - 0.2;
  const roots = at(tl, "he1", /roots/);
  const he2 = line(tl, "he2").start, fem = at(tl, "he2", /feminine/);
  const aram = at(tl, "he4", /chokmeta/) - 0.15;
  const gift = at(tl, "he4", /gift/);
  // the main word: big, then up and dim while the root letters step out, then back down for the family
  const up = k(t, roots, 0.5) * (1 - k(t, he2, 0.5));
  const down = k(t, he2, 0.5);
  const y = h.y - 80 - 300 * up + 230 * down;
  const he3s = line(tl, "he3").start;
  const mainO = (1 - 0.7 * up) * (1 - k(t, he3s - 0.3, 0.4)) * win(t, s1 - 0.3, e4 + 0.3);
  const rootIdx = new Set([0, 1, 2]);
  const showRoot = k(t, roots, 0.3);
  const endingI = g.hebrew.clusters.length - 1;
  const rootRun = g.root;
  const names = ["CHET", "KAF", "MEM"];
  const nameAt = [/^chet/, /^kaf/, /^mem/].map((re) => at(tl, "he1", re));
  const rootO = win(t, roots, he2 + 0.2, 0.3, 0.4);
  const fam0 = g.family0, famI = d.root_family?.[0];
  return (
    <>
      <Place x={h.x} y={y} z={h.z} opacity={mainO}>
        <div style={{ textAlign: "center" }}>
          <DrawnWord run={g.hebrew} t={t} at={drawAt} per={0.16} color={p.text} glow={p.grid} scale={0.8}
            colorOf={(i) => (showRoot > 0 && rootIdx.has(i) && down === 0 ? p.cyan : down > 0 && i === endingI && t > fem ? p.accent : undefined)} />
          <div style={{ ...mono(40, p.dim), marginTop: 10, opacity: k(t, drawAt + 0.6) * (1 - up * k(t, at(tl, "he1", /wise/) - 0.3, 0.3)) }}>{c.hebrew_translit.toUpperCase()} · <span style={{ color: p.cyan }}>{c.hebrew_pron}</span></div>
          {down > 0 && <div style={{ ...mono(30, p.accent), marginTop: 10, opacity: k(t, fem, 0.3) }}>+ {d.root_family?.[1]?.ending_gloss?.toUpperCase() ?? "FEMININE ENDING"} → WISDOM</div>}
        </div>
      </Place>
      {/* the three root letters step forward, named as they are spoken */}
      {rootRun && rootO > 0 && rootRun.clusters.map((cl, i) => {
        const x = (1 - i) * 300; // reading order runs right to left
        const a = nameAt[i] - 0.1;
        return (
          <Place key={i} x={h.x + x} y={h.y + 170} z={h.z + 160 + i * 30} opacity={rootO * k(t, a - 0.1, 0.2)} ry={(1 - i) * -10}>
            <div style={{ textAlign: "center" }}>
              <Letter run={rootRun} i={i} draw={k(t, a, 0.4)} fill={k(t, a + 0.25, 0.3)} color={p.cyan} glow={p.cyan} scale={0.95} />
              <div style={{ ...mono(34, p.text), marginTop: -10 }}>{names[i]}</div>
            </div>
          </Place>
        );
      })}
      {/* the root's meaning: one line in the clear space between the raised word and the root letters, so it never covers a letter or its name */}
      <Place x={h.x} y={h.y - 80 - 300 + 250} z={h.z} opacity={rootO * k(t, at(tl, "he1", /wise/), 0.3)}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <span style={{ ...mono(30, p.dim) }}>ROOT {c.root_translit} · </span>
          <span style={{ fontFamily: FONT.serif, fontStyle: "italic", fontSize: 50, color: p.text }}>“{c.root_gloss?.split(",")[0]}”</span>
        </div>
      </Place>
      {/* the family: chakham, a wise person */}
      {fam0 && famI && (
        <Place x={h.x} y={h.y - 340} z={h.z} opacity={win(t, he2 - 0.1, he3s, 0.35, 0.4)}>
          <div style={{ textAlign: "center" }}>
            <DrawnWord run={fam0} t={t} at={at(tl, "he2", /chakham/) - 0.2} per={0.14} color={p.text} glow={p.cyan} scale={0.62} />
            <div style={{ ...mono(34, p.dim), marginTop: 4 }}>{famI.translit.toUpperCase()} · <span style={{ color: p.cyan }}>{famI.gloss.toUpperCase()}</span></div>
          </div>
        </Place>
      )}
      <Blueprint tl={tl} t={t} p={p} g={g} />
      {/* Aramaic: same root, another ending; light comes down on it */}
      {g.aramaic && (
        <>
          <Place x={h.x} y={h.y - 60} z={h.z} opacity={win(t, aram - 0.2, e4 + 0.3)}>
            <div style={{ textAlign: "center" }}>
              <DrawnWord run={g.aramaic} t={t} at={aram} per={0.12} color={p.text} glow={p.grid} scale={0.72}
                colorOf={(i) => (i >= g.aramaic.clusters.length - 2 && t > aram + 0.9 ? p.accent : undefined)} />
              <div style={{ ...mono(38, p.dim), marginTop: 8, opacity: k(t, aram + 0.7) }}>{(c.aramaic_translit ?? "").toUpperCase()}</div>
              <div style={{ ...mono(34, p.cyan), marginTop: 4, opacity: k(t, aram + 0.7) }}>{c.aramaic_pron}</div>
              <div style={{ ...mono(28, p.accent), marginTop: 10, opacity: k(t, aram + 1.1) }}>{d.root_family?.[2]?.ending_gloss?.toUpperCase() ?? ""}</div>
            </div>
          </Place>
          <Beam x={h.x} y={h.y - 60} z={h.z - 40} t={t} at={gift} out={e4 + 0.3} p={p} />
        </>
      )}
    </>
  );
};

/** A column of light from above, with motes falling through it. */
const Beam: React.FC<{ x: number; y: number; z: number; t: number; at: number; out: number; p: Palette }> = ({ x, y, z, t, at: a, out, p }) => {
  const o = win(t, a, out, 0.5, 0.4);
  if (o <= 0) return null;
  return (
    <>
      <Place x={x} y={y - 900} z={z} opacity={o}>
        <div style={{ width: 520, height: 2000, background: `linear-gradient(180deg, transparent, ${p.accent}55 35%, ${p.accent}22 80%, transparent)`, filter: "blur(10px)", clipPath: "polygon(38% 0, 62% 0, 100% 100%, 0 100%)" }} />
      </Place>
      {Array.from({ length: 22 }).map((_, i) => {
        const yy = y - 1500 + (((t - a) * 260 + random(`m${i}`) * 1800) % 1800);
        return (
          <Place key={i} x={x + (random(`mx${i}`) - 0.5) * 380} y={yy} z={z + (random(`mz${i}`) - 0.5) * 300} opacity={o * 0.9}>
            <div style={{ width: 8, height: 8, borderRadius: 9, background: p.accent, boxShadow: `0 0 14px ${p.accent}` }} />
          </Place>
        );
      })}
    </>
  );
};

/** The tabernacle plan, drawn in light on the floor: the "skill" beat. Proportions from Exodus 26–27 (court 100 × 50 cubits). */
const Blueprint: React.FC<Ctx> = ({ tl, t, p }) => {
  const b = AT.blueprint;
  const a = at(tl, "he3", /god/) - 0.3, e = end(tl, "he3");
  const o = win(t, at(tl, "he3", /skill/) - 0.3, e + 0.2, 0.4, 0.5);
  if (o <= 0) return null;
  const dr = (i: number) => k(t, a + i * 0.28, 1.1);
  const u = 18; // px per cubit
  const W = 50 * u, L = 100 * u;
  const path = (d: string, i: number, col = p.cyan, w = 5) => (
    <g key={i}>
      <path d={d} fill="none" stroke={col} strokeWidth={w * 3} opacity={0.18} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - dr(i)} />
      <path d={d} fill="none" stroke={col} strokeWidth={w} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - dr(i)} strokeLinejoin="round" />
    </g>
  );
  const x0 = -W / 2, y0 = -L / 2; // y runs away from the camera (far end = west)
  const gate = 20 * u;
  return (
    <Place x={b.x} y={b.y - 2} z={b.z} rx={90} opacity={o} flat>
      <svg width={W + 300} height={L + 300} viewBox={`${x0 - 150} ${y0 - 150} ${W + 300} ${L + 300}`} style={{ overflow: "visible", filter: `drop-shadow(0 0 10px ${p.cyan})` }}>
        {path(`M ${-gate / 2} ${-y0} H ${x0} V ${y0} H ${-x0} V ${-y0} H ${gate / 2}`, 0)}
        {path(`M ${-5 * u} ${y0 + 20 * u} h ${10 * u} v ${30 * u} h ${-10 * u} Z`, 1, p.accent)}
        {path(`M ${-5 * u} ${y0 + 30 * u} h ${10 * u}`, 2, p.accent, 4)}
        {path(`M ${-3.5 * u} ${-y0 - 32 * u} h ${7 * u} v ${7 * u} h ${-7 * u} Z`, 3, p.grid)}
        {path(`M ${0} ${-y0 - 47 * u} m -${1.6 * u} 0 a ${1.6 * u} ${1.6 * u} 0 1 0 ${3.2 * u} 0 a ${1.6 * u} ${1.6 * u} 0 1 0 -${3.2 * u} 0`, 4, p.grid)}
        <text x={0} y={-y0 + 70} textAnchor="middle" fill={p.text} opacity={k(t, a + 1.4)} style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 40, letterSpacing: 6 }}>{(tl.design.blueprint_ref ?? "").toUpperCase()} · BEZALEL</text>
        <text x={0} y={y0 - 50} textAnchor="middle" fill={p.accent} opacity={k(t, a + 1.0)} style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 34, letterSpacing: 5 }}>100 × 50 CUBITS</text>
      </svg>
    </Place>
  );
};

/** "Skill" in the air over the plan. */
export const SkillWord: React.FC<Ctx> = ({ tl, t, p }) => {
  const b = AT.blueprint;
  const a = at(tl, "he3", /skill/);
  const o = win(t, a - 0.1, at(tl, "he3", /god/) + 0.7, 0.25, 0.4);
  if (o <= 0) return null;
  return (
    <Place x={b.x} y={-320} z={b.z + 500} opacity={o} scale={pop(t, a)}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: 130, letterSpacing: 12, color: p.text, textShadow: glowText(p.accent, 1.2) }}>SKILL</div>
        <div style={{ ...mono(30, p.dim), marginTop: 4 }}>BEFORE INSIGHT</div>
      </div>
    </Place>
  );
};

// =============================================================== 4. Greek
const Tablet: React.FC<{ lang: string; refText: string; text: string; keyWord: string; rtl?: boolean; p: Palette; t: number; hot: number; note?: string; gloss?: string }> = ({ lang, refText, text, keyWord, rtl, p, hot, note, gloss }) => {
  const i = text.indexOf(keyWord);
  return (
    <div style={{ width: 820, padding: "34px 40px 30px", borderRadius: 26, background: "rgba(8,2,26,0.72)", border: `2px solid ${p.cyan}88`, boxShadow: `0 0 40px ${p.grid}44, inset 0 0 60px ${p.grid}22`, textAlign: "center" }}>
      <div style={{ ...mono(26, p.cyan) }}>{lang.toUpperCase()}</div>
      <div style={{ ...mono(24, p.dim), marginTop: 4 }}>{refText.toUpperCase()}</div>
      <div style={{ direction: rtl ? "rtl" : "ltr", fontFamily: rtl ? FONT.hebrew : FONT.serif, fontSize: rtl ? 66 : 58, lineHeight: 1.45, color: p.text, marginTop: 18 }}>
        {i >= 0 ? (
          <>
            {text.slice(0, i)}
            <span style={{ color: p.accent, textShadow: glowText(p.accent, 0.5 + hot), fontWeight: 600 }}>{keyWord}</span>
            {text.slice(i + keyWord.length)}
          </>
        ) : text}
      </div>
      {gloss && <div style={{ fontFamily: FONT.serif, fontStyle: "italic", fontSize: 34, color: p.dim, marginTop: 10 }}>{gloss}</div>}
      {note && <div style={{ ...mono(22, p.dim), marginTop: 14 }}>{note.toUpperCase()}</div>}
    </div>
  );
};

export const GreekStation: React.FC<Ctx> = ({ tl, t, p, g }) => {
  const br = tl.design.bridge;
  if (!br) return null;
  const s = line(tl, "gr1").start, e = end(tl, "gr3");
  if (t < s - 1.2 || t > e + 1) return null;
  const go = at(tl, "gr1", /greek/), soph = at(tl, "gr1", /sophia/);
  const phil = at(tl, "gr2", /philosophy/), homer = at(tl, "gr2", /oldest/), carp = at(tl, "gr2", /carpenter/);
  const ot = AT.ot, lx = AT.lxx, cr = AT.craft;
  const travel = k(t, go - 0.2, Math.max(0.6, soph - go + 0.2));
  const dots = 26;
  const fam: { word: string; gloss: string }[] = tl.design.greek_family ?? [];
  return (
    <>
      <Place x={ot.x} y={ot.y} z={ot.z} opacity={win(t, s - 0.6, phil, 0.4, 0.5)} ry={8}>
        <Tablet lang={br.ot.lang} refText={br.ot.ref} text={br.ot.text} keyWord={br.ot.key} rtl p={p} t={t} hot={1 - travel} />
      </Place>
      {/* the light path from the Hebrew page to the Greek one */}
      {Array.from({ length: dots }).map((_, i) => {
        const u = i / (dots - 1);
        const lit = k(travel, u - 0.04, 0.04);
        const x = ot.x + (lx.x - ot.x) * u, z = ot.z + (lx.z - ot.z) * u, y = ot.y + 60 - Math.sin(u * Math.PI) * 220;
        return (
          <Place key={i} x={x} y={y} z={z} opacity={win(t, go - 0.3, phil, 0.3, 0.5) * (0.25 + 0.75 * lit)}>
            <div style={{ width: 18, height: 18, borderRadius: 20, background: lit > 0.5 ? p.accent : p.cyan, boxShadow: `0 0 ${10 + 24 * lit}px ${lit > 0.5 ? p.accent : p.cyan}` }} />
          </Place>
        );
      })}
      <Place x={lx.x} y={lx.y + 40} z={lx.z} opacity={win(t, go, homer - 0.2, 0.4, 0.5)} ry={-8}>
        <Tablet lang={br.lxx.lang} refText={br.lxx.ref} text={br.lxx.text} keyWord={br.lxx.key} p={p} t={t} hot={k(t, soph, 0.4)} note={br.lxx.note} />
      </Place>
      {g.greek && (
        <Place x={lx.x} y={lx.y - 360} z={lx.z + 60} opacity={win(t, soph - 0.25, homer - 0.2, 0.3, 0.5)}>
          <div style={{ textAlign: "center" }}>
            <DrawnWord run={g.greek} t={t} at={soph - 0.25} per={0.1} color={p.text} glow={p.accent} scale={0.75} />
            <div style={{ ...mono(38, p.dim), marginTop: 2 }}>{tl.card.greek_translit.toUpperCase()} · <span style={{ color: p.cyan }}>{tl.card.greek_pron}</span></div>
          </div>
        </Place>
      )}
      {fam[0] && (
        <Place x={lx.x} y={lx.y + 330} z={lx.z + 220} opacity={win(t, phil - 0.2, homer - 0.1, 0.3, 0.4)} scale={0.85 * pop(t, phil - 0.2)}>
          <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
            <div style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: 96, letterSpacing: 6, color: p.text, textShadow: glowText(p.grid, 0.9) }}>
              {fam[0].word.split("·").map((part, i) => <span key={i} style={i === 1 ? { color: p.accent, textShadow: glowText(p.accent, 0.9) } : {}}>{part}</span>)}
            </div>
            <div style={{ fontFamily: FONT.serif, fontStyle: "italic", fontSize: 46, color: p.cyan, opacity: k(t, at(tl, "gr2", /love/), 0.3) }}>{fam[0].gloss}</div>
          </div>
        </Place>
      )}
      {/* Homer's carpenter: a chalk line snaps straight along a ship's timber */}
      <Place x={cr.x} y={cr.y + 60} z={cr.z} opacity={win(t, homer - 0.3, line(tl, "gr3").start + 0.3, 0.4, 0.5)} ry={-6}>
        <div style={{ textAlign: "center" }}>
          <svg width={860} height={260} style={{ display: "block", margin: "18px auto 0", overflow: "visible" }}>
            <rect x={40} y={100} width={780} height={90} rx={10} fill="rgba(40,18,6,0.6)" stroke={p.accent} strokeWidth={4} />
            {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${60 + i * 190} 118 q 60 ${10 + i * 4} 150 0`} stroke={p.accent} strokeOpacity={0.4} strokeWidth={3} fill="none" />)}
            {(() => {
              const snap = k(t, carp, 0.18), sag = (1 - snap) * 70 * (t > carp ? Math.cos((t - carp) * 30) * Math.exp(-(t - carp) * 5) + 1 : 1);
              return (
                <g style={{ filter: `drop-shadow(0 0 10px ${p.cyan})` }}>
                  <path d={`M 30 100 Q 430 ${100 + sag} 830 100`} stroke={p.cyan} strokeWidth={5} fill="none" />
                  <circle cx={30} cy={100} r={12} fill={p.cyan} /><circle cx={830} cy={100} r={12} fill={p.cyan} />
                </g>
              );
            })()}
          </svg>
          <div style={{ fontFamily: FONT.serif, fontSize: 64, color: p.text, opacity: k(t, carp, 0.3) }}>
            <span style={{ color: p.accent, fontStyle: "italic" }}>sophia</span> = a carpenter’s skill
          </div>
        </div>
      </Place>
      <Vault tl={tl} t={t} p={p} g={g} />
    </>
  );
};

/** Job's hidden wisdom, and where Paul says it is hidden. */
const Vault: React.FC<Ctx> = ({ tl, t, p }) => {
  const nt = AT.nt, br = tl.design.bridge;
  const l = line(tl, "gr3");
  const hid = at(tl, "gr3", /hidden/), open = at(tl, "gr3", /christ/), e = l.end;
  const o = win(t, l.start - 0.5, e + 0.4, 0.4, 0.5);
  if (o <= 0) return null;
  const op = easeOut(k(t, open - 0.15, 0.8));
  const q = l.quote;
  const quoteText = q?.text ?? l.text.slice(l.text.indexOf(":") + 1).trim();
  const hex = (r: number) => Array.from({ length: 6 }).map((_, i) => { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; return `${r * Math.cos(a)},${r * Math.sin(a)}`; }).join(" ");
  return (
    <>
      <Place x={nt.x} y={nt.y - 40} z={nt.z - 60} opacity={o}>
        <svg width={900} height={900} viewBox="-450 -450 900 900" style={{ overflow: "visible" }}>
          <defs>
            <radialGradient id="vaultlight"><stop offset="0" stopColor="#ffffff" stopOpacity={0.95} /><stop offset="0.35" stopColor={p.accent} stopOpacity={0.6} /><stop offset="1" stopColor={p.accent} stopOpacity={0} /></radialGradient>
            <clipPath id="hexclip"><polygon points={hex(380)} /></clipPath>
          </defs>
          <circle r={440 * op + 1} fill="url(#vaultlight)" opacity={op} />
          <g clipPath="url(#hexclip)">
            <rect x={-400 - 380 * op} y={-400} width={400} height={800} fill="rgba(10,3,30,0.92)" stroke={p.grid} strokeWidth={4} />
            <rect x={0 + 380 * op} y={-400} width={400} height={800} fill="rgba(10,3,30,0.92)" stroke={p.grid} strokeWidth={4} />
          </g>
          <polygon points={hex(380)} fill="none" stroke={p.cyan} strokeWidth={14} opacity={0.25} />
          <polygon points={hex(380)} fill="none" stroke={p.cyan} strokeWidth={5} />
          <text x={0} y={14} textAnchor="middle" fill={p.text} opacity={k(t, hid, 0.3) * (1 - op)} style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: 92, letterSpacing: 12 }}>HIDDEN</text>
          <text x={0} y={80} textAnchor="middle" fill={p.dim} opacity={k(t, hid, 0.3) * (1 - op)} style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 30, letterSpacing: 5 }}>JOB 28:21</text>
        </svg>
      </Place>
      <Place x={nt.x} y={nt.y - 330} z={nt.z + 40} opacity={o * k(t, open + 0.3, 0.5)}>
        <div style={{ ...mono(26, p.cyan), textAlign: "center" }}>{br.nt.lang.toUpperCase()} · {br.nt.ref.toUpperCase()}</div>
        <div style={{ fontFamily: FONT.serif, fontSize: 44, color: p.text, textAlign: "center", marginTop: 10, whiteSpace: "nowrap", textShadow: `0 0 20px ${p.grid}` }}>
          {br.nt.text.split(br.nt.key).flatMap((part: string, i: number) => i ? [<span key={i} style={{ color: p.accent, textShadow: glowText(p.accent, 0.7) }}>{br.nt.key}</span>, part] : [part])}
        </div>
        {br.nt.gloss && <div style={{ fontFamily: FONT.serif, fontStyle: "italic", fontSize: 34, color: p.dim, textAlign: "center", marginTop: 6 }}>{br.nt.gloss}</div>}
      </Place>
      <Place x={nt.x} y={nt.y + 260} z={nt.z + 120} opacity={o}>
        <div style={{ width: 860, padding: "26px 34px", borderRadius: 22, background: "rgba(6,1,20,0.74)", border: `2px solid ${p.accent}88`, textAlign: "center" }}>
          <SpokenQuote l={l} from={open - 0.3} t={t} p={p} />
          <div style={{ ...mono(26, p.accent), marginTop: 14, opacity: k(t, open, 0.4) }}>{(q?.ref ?? "").toUpperCase()}{q?.translation ? ` · ${q.translation}` : ""}</div>
        </div>
      </Place>
      {quoteText && null}
    </>
  );
};

/** The spoken words of a line from a given moment on, revealed as they are said. */
const SpokenQuote: React.FC<{ l: Line; from: number; t: number; p: Palette }> = ({ l, from, t, p }) => {
  const words = l.words.filter((w) => w.s >= from);
  return (
    <div style={{ fontFamily: FONT.serif, fontSize: 50, lineHeight: 1.3, color: p.text }}>
      {words.map((w, i) => {
        const o = k(t, w.s - 0.05, 0.14);
        const hot = /wisdom/i.test(w.w);
        return <span key={i} style={{ display: "inline-block", marginRight: 13, opacity: o, color: hot ? p.accent : undefined, textShadow: hot ? glowText(p.accent, 0.6) : undefined }}>{w.w.replace(/^[a-z]/, (c, j) => (i === 0 ? c.toUpperCase() : c))}</span>;
      })}
    </div>
  );
};

// =============================================================== 5. The Everyday
export const EverydayStation: React.FC<Ctx> = ({ tl, t, p, g }) => {
  const ev = tl.design.everyday ?? {};
  const s = line(tl, "ev1").start, e = end(tl, "ev2");
  if (t < s - 1.2 || t > e + 1.5) return null;
  const hp = AT.heart, pl = AT.pillars;
  const listen = at(tl, "ev1", /listening/), wise = at(tl, "ev1", /wise/), sol = at(tl, "ev1", /solomon/);
  const heartDraw = k(t, listen - 0.2, 0.9), heartFill = k(t, wise, 0.6);
  const knowing = at(tl, "ev2", /knowing/), skill = at(tl, "ev2", /skill/), living = at(tl, "ev2", /living/), fear = at(tl, "ev2", /fear/);
  const heartPath = "M 0 120 C -40 85 -170 20 -170 -60 C -170 -125 -105 -160 -55 -150 C -25 -144 -8 -122 0 -100 C 8 -122 25 -144 55 -150 C 105 -160 170 -125 170 -60 C 170 20 40 85 0 120 Z";
  return (
    <>
      {/* crown */}
      <Place x={hp.x} y={hp.y - 720} z={hp.z} opacity={win(t, sol - 0.2, line(tl, "ev2").start + 0.2, 0.4, 0.5)}>
        <svg width={260} height={140} viewBox="-130 -80 260 140" style={{ overflow: "visible", filter: `drop-shadow(0 0 12px ${p.accent})` }}>
          <path d="M -100 40 L -110 -50 L -50 0 L 0 -70 L 50 0 L 110 -50 L 100 40 Z" fill="none" stroke={p.accent} strokeWidth={6} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - k(t, sol - 0.2, 0.8)} strokeLinejoin="round" />
        </svg>
        <div style={{ ...mono(28, p.dim), textAlign: "center", opacity: k(t, sol, 0.4) }}>SOLOMON · SHLOMO</div>
      </Place>
      {/* the heart: drawn as "listening", filled gold when it is given as "wise" */}
      <Place x={hp.x} y={hp.y} z={hp.z} opacity={win(t, listen - 0.3, skill, 0.3, 0.6)}>
        <svg width={460} height={360} viewBox="-230 -180 460 330" style={{ overflow: "visible", filter: `drop-shadow(0 0 ${14 + 20 * heartFill}px ${heartFill > 0 ? p.accent : p.grid})` }}>
          <path d={heartPath} fill={p.accent} fillOpacity={0.35 * heartFill} stroke={heartFill > 0.3 ? p.accent : p.grid} strokeWidth={7} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - heartDraw} strokeLinejoin="round" />
        </svg>
      </Place>
      {g.asked && ev.asked && (
        <Place x={hp.x} y={hp.y - 380} z={hp.z + 80} opacity={win(t, listen - 0.2, wise - 0.1, 0.3, 0.4)}>
          <div style={{ textAlign: "center" }}>
            <DrawnWord run={g.asked} t={t} at={listen - 0.2} per={0.1} color={p.text} glow={p.grid} scale={0.5} />
            <div style={{ ...mono(32, p.dim) }}>{ev.asked.translit.toUpperCase()} · <span style={{ color: p.cyan }}>{ev.asked.gloss.toUpperCase()}</span></div>
          </div>
        </Place>
      )}
      {g.given && ev.given && (
        <Place x={hp.x} y={hp.y - 380} z={hp.z + 80} opacity={win(t, wise - 0.1, skill, 0.3, 0.5)}>
          <div style={{ textAlign: "center" }}>
            <DrawnWord run={g.given} t={t} at={at(tl, "ev1", /lev/) - 0.25} per={0.12} color={p.text} glow={p.accent} scale={0.55} colorOf={(i) => (i >= 2 ? p.accent : undefined)} />
            <div style={{ ...mono(32, p.dim) }}>{ev.given.translit.toUpperCase()} · <span style={{ color: p.accent }}>{ev.given.gloss.toUpperCase()}</span></div>
          </div>
        </Place>
      )}
      {/* the seven pillars rise; the lintel names where it starts */}
      {Array.from({ length: 7 }).map((_, i) => {
        const x = (i - 3) * 230, z = pl.z - Math.abs(i - 3) * 60;
        const rise = easeOut(k(t, skill - 0.4 + i * 0.08, 0.7));
        const hgt = 620;
        return (
          <Place key={i} x={pl.x + x} y={FLOOR - (hgt / 2) * rise} z={z} opacity={rise}>
            <div style={{ width: 90, height: hgt * rise, borderRadius: 6, background: `linear-gradient(180deg, ${p.text}ee, ${p.dim}88)`, boxShadow: `0 0 28px ${p.accent}66, inset -16px 0 24px rgba(0,0,0,0.3)` }} />
          </Place>
        );
      })}
      <Place x={pl.x} y={FLOOR - 650} z={pl.z - 20} opacity={k(t, fear - 0.3, 0.4)} scale={0.9 + 0.1 * k(t, fear - 0.3, 0.4)}>
        <div style={{ width: 1700, padding: "22px 0", borderRadius: 8, background: `linear-gradient(180deg, ${p.text}f0, ${p.dim}cc)`, textAlign: "center", boxShadow: `0 0 40px ${p.accent}` }}>
          <span style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: 64, letterSpacing: 10, color: "#1a0b2e" }}>{ev.lintel}</span>
        </div>
      </Place>
      <Place x={pl.x} y={-780} z={pl.z + 700} opacity={win(t, knowing - 0.2, e + 1, 0.3, 0.5)}>
        <div style={{ textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ display: "inline-block", position: "relative", fontFamily: FONT.display, fontWeight: 700, fontSize: 66, letterSpacing: 8, color: p.dim, opacity: 1 - 0.5 * k(t, knowing + 0.5, 0.3) }}>
            {ev.crossed}
            <div style={{ position: "absolute", left: -10, top: "52%", height: 7, width: `${104 * k(t, knowing + 0.3, 0.3)}%`, background: "#ff5a6e", boxShadow: "0 0 14px #ff5a6e" }} />
          </div>
          {(ev.lines ?? []).map((s: string, i: number) => {
            const a = i === 0 ? skill : living;
            return <div key={i} style={{ fontFamily: FONT.display, fontWeight: 900, fontSize: 92, letterSpacing: 8, color: p.text, textShadow: glowText(p.accent, 1), opacity: k(t, a - 0.1, 0.25), transform: `scale(${pop(t, a - 0.1) || 0.001})` }}>{s}</div>;
          })}
        </div>
      </Place>
    </>
  );
};

// =============================================================== 6. The Forge
const CardBack: React.FC<{ w: number; p: Palette; glow?: number; src?: string }> = ({ w, p, glow = 0, src }) => src ? (
  // the real Towerfall card back
  <Img src={staticFile(src)} style={{ width: w, height: w * 1264 / 848, borderRadius: w * 0.05, display: "block", boxShadow: `0 0 ${20 + 50 * glow}px ${glow > 0 ? p.accent : "#000"}` }} />
) : (
  <div style={{ width: w, height: w * 1.5, borderRadius: w * 0.07, background: "#14234a", border: `${w * 0.02}px solid #d8b25a`, boxShadow: `0 0 ${20 + 50 * glow}px ${glow > 0 ? p.accent : "#000"}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
    <div style={{ width: w * 0.62, height: w * 0.62, borderRadius: 999, border: `${w * 0.02}px solid #d8b25a`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT.display, fontWeight: 900, fontSize: w * 0.36, color: "#d8b25a" }}>H</div>
  </div>
);

export const ForgeStation: React.FC<Ctx> = ({ tl, t, p }) => {
  const tw = AT.tower, gm = tl.design.game ?? { reveal: 5, keep: 2 };
  const s = line(tl, "gm1").start;
  if (t < s - 1.5) return null;
  const cardAt = at(tl, "gm1", /card/), five = at(tl, "gm1", /five/), keep = at(tl, "gm1", /keep/), find = line(tl, "gm2").start;
  const n = gm.reveal ?? 5, kn = gm.keep ?? 2;
  const kept = new Set(Array.from({ length: kn }).map((_, i) => Math.round(((i + 1) * (n - 1)) / (kn + 1))));
  return (
    <>
      {/* the Tower: a stack of card backs */}
      {Array.from({ length: 12 }).map((_, i) => (
        <Place key={`s${i}`} x={tw.x - 340} y={tw.y + 360 - i * 14} z={tw.z - 120} rx={75} opacity={k(t, s - 0.5, 0.5)}>
          <CardBack w={200} p={p} src={tl.card.back_src} />
        </Place>
      ))}
      <Place x={tw.x - 340} y={tw.y + 150} z={tw.z - 120} opacity={k(t, s - 0.3, 0.5)}>
        <div style={{ ...mono(26, p.dim) }}>THE TOWER</div>
      </Place>
      {/* the card itself spins in */}
      <Place x={tw.x + 60} y={tw.y - 30} z={tw.z} ry={(1 - easeOut(k(t, cardAt - 0.4, 0.9))) * 180} opacity={k(t, cardAt - 0.4, 0.3)} scale={1 - 0.25 * k(t, find, 0.6)}>
        <div style={{ filter: `drop-shadow(0 0 30px ${p.accent}88)` }}><CardFace card={tl.card} width={480} /></div>
      </Place>
      {/* top five fan out from the Tower; keep two */}
      {Array.from({ length: n }).map((_, i) => {
        const a = five + i * 0.09;
        const u = easeOut(k(t, a, 0.5));
        const isKept = kept.has(i);
        const kk = easeOut(k(t, keep, 0.5));
        const ang = (i - (n - 1) / 2) * 13;
        const x = tw.x - 340 + u * ((i - (n - 1) / 2) * 170 + 400);
        const y = tw.y + 340 - u * 660 - (isKept ? kk * 60 : -kk * 300);
        const o = u * (isKept ? 1 : 1 - kk);
        if (o <= 0.01) return null;
        return (
          <Place key={`f${i}`} x={x} y={y} z={tw.z + 160 + i * 6} rz={ang * u * (1 - kk * 0.6)} opacity={o * (1 - k(t, find, 0.5))}>
            <CardBack w={150} p={p} glow={isKept ? kk : 0} src={tl.card.back_src} />
          </Place>
        );
      })}
    </>
  );
};

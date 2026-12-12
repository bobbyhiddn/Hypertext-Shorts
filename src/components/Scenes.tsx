import React from "react";
import { interpolate, Easing } from "remotion";
import { FONT } from "../fonts";
import { clamp, ease, lineById, segment, windowed, wordAt } from "../lib";
import type { Palette } from "../theme";
import type { Timeline } from "../types";
import { CardFace } from "./CardFace";
import { Chip, Glyph, glow, Translit } from "./Text";

type P = { tl: Timeline; t: number; p: Palette };

/** Cold open: the verse types on word by word with the narrator; the word of the day lights up. */
export const HookScene: React.FC<P> = ({ tl, t, p }) => {
  const seg = tl.segments[0];
  const verse = seg.lines.find((l) => l.cue === "verse");
  const intro = seg.lines.find((l) => l.cue === "intro");
  const zoom = interpolate(t, [tl.warp.start, tl.warp.end - 0.2], [1, 3.2], { ...clamp, easing: Easing.in(Easing.cubic) });
  const fade = interpolate(t, [tl.warp.start + 0.1, tl.warp.end - 0.3], [1, 0], clamp);
  if (fade <= 0 || !verse) return null;
  const hl = tl.verse.highlight.toLowerCase();
  const lift = intro ? interpolate(t, [intro.start - 0.2, intro.start + 0.4], [0, -170], { ...clamp, easing: Easing.inOut(Easing.cubic) }) : 0;
  const dimVerse = intro ? interpolate(t, [intro.start, intro.start + 0.5], [1, 0.55], clamp) : 1;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: fade, transform: `scale(${zoom})`, transformOrigin: "540px 700px" }}>
      <div style={{ position: "absolute", top: 430 + lift, left: 0, right: 0, textAlign: "center", fontFamily: FONT.mono, fontSize: 34, letterSpacing: 10, color: p.cyan, opacity: interpolate(t, [0.1, 0.6], [0, 1], clamp) }}>
        {tl.verse.ref.toUpperCase()}
      </div>
      <div style={{ position: "absolute", top: 510 + lift, left: 90, right: 90, textAlign: "center", fontFamily: FONT.serif, fontSize: 74, lineHeight: 1.32, color: p.text, opacity: dimVerse }}>
        {verse.words.map((w, i) => {
          const isHl = w.w.toLowerCase().replace(/[^a-z]/g, "") === hl;
          const o = interpolate(t, [w.s - 0.05, w.s + 0.18], [0, 1], clamp);
          const y = interpolate(t, [w.s - 0.05, w.s + 0.25], [24, 0], clamp);
          const pulse = isHl ? interpolate(t, [w.s, w.s + 0.12, w.s + 0.6], [1, 1.22, 1.06], clamp) : 1;
          const jitter = isHl && t > w.s && t < w.s + 0.22 ? Math.sin(t * 90) * 6 : 0;
          return (
            <span key={i} style={{ display: "inline-block", marginRight: 20, opacity: o, transform: `translate(${jitter}px, ${y}px) scale(${pulse})`, filter: `blur(${(1 - o) * 8}px)`, color: isHl ? p.accent : p.text, fontWeight: isHl ? 600 : 400, textShadow: isHl ? glow(p.sunB, 0.9) : `0 0 18px ${p.skyMid}` }}>
              {w.w}
            </span>
          );
        })}
      </div>
      {intro && (() => {
        const at = wordAt(intro, /hypertext/, intro.start + 1.5);
        const letters = "HYPERTEXT".split("");
        return (
          <div style={{ position: "absolute", top: 860, left: 0, right: 0, textAlign: "center", fontFamily: FONT.display, fontWeight: 900, fontSize: 112, letterSpacing: 10 }}>
            {letters.map((c, i) => {
              const o = interpolate(t, [at - 0.15 + i * 0.035, at + i * 0.035 + 0.1], [0, 1], clamp);
              return <span key={i} style={{ opacity: o, color: i % 2 ? p.cyan : p.grid, textShadow: glow(i % 2 ? p.cyan : p.grid, 0.8) }}>{c}</span>;
            })}
          </div>
        );
      })()}
    </div>
  );
};

/** The English word and where it comes from. */
export const WordScene: React.FC<P> = ({ tl, t, p }) => {
  const seg = segment(tl, "english");
  const o = windowed(t, seg.start, seg.end - 0.1, 0.25, 0.4);
  if (o <= 0) return null;
  const en1 = lineById(tl, "en1"), en2 = lineById(tl, "en2");
  const letters = tl.card.word.split("");
  const tWise = wordAt(en1, /^wise/, seg.start + 1.2), tDom = wordAt(en1, /^dom/, seg.start + 1.8);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: o }}>
      <div style={{ position: "absolute", top: 470, left: 0, right: 0, textAlign: "center", fontFamily: FONT.display, fontWeight: 900, fontSize: 150, letterSpacing: 14 }}>
        {letters.map((c, i) => {
          const a = interpolate(t, [seg.start + i * 0.05, seg.start + i * 0.05 + 0.2], [0, 1], clamp);
          return <span key={i} style={{ opacity: a, color: p.accent, textShadow: glow(p.sunB, 1) }}>{c}</span>;
        })}
      </div>
      <div style={{ position: "absolute", top: 700, left: 0, right: 0, display: "flex", justifyContent: "center", alignItems: "center", gap: 26 }}>
        {[{ at: tWise, a: "wīs", b: "wise" }, { at: tDom, a: "dōm", b: "state, judgment" }].map((x, i) => {
          const a = interpolate(t, [x.at - 0.05, x.at + 0.3], [0, 1], clamp);
          return (
            <React.Fragment key={i}>
              {i === 1 && <span style={{ opacity: a, fontFamily: FONT.display, fontSize: 60, color: p.cyan }}>+</span>}
              <div style={{ opacity: a, transform: `translateY(${(1 - a) * 20}px)`, border: `2px solid ${p.cyan}`, borderRadius: 16, padding: "16px 26px", background: "rgba(8,2,24,0.55)", textAlign: "center" }}>
                <div style={{ fontFamily: FONT.serif, fontSize: 64, color: p.text }}>{x.a}</div>
                <div style={{ fontFamily: FONT.mono, fontSize: 24, color: p.cyan, letterSpacing: 2 }}>{x.b}</div>
              </div>
            </React.Fragment>
          );
        })}
      </div>
      <div style={{ position: "absolute", top: 930, left: 0, right: 0, textAlign: "center", fontFamily: FONT.mono, fontSize: 28, letterSpacing: 6, color: p.dim, opacity: interpolate(t, [tDom + 0.3, tDom + 0.7], [0, 1], clamp) }}>
        OLD ENGLISH
      </div>
      {en2 && (
        <div style={{ position: "absolute", top: 1000, left: 110, right: 110, textAlign: "center", fontFamily: FONT.serif, fontStyle: "italic", fontSize: 40, lineHeight: 1.35, color: p.text, opacity: interpolate(t, [en2.start, en2.start + 0.5], [0, 1], clamp) }}>
          experience, knowledge, and good judgment
        </div>
      )}
    </div>
  );
};

/** Hebrew, with the Aramaic form folded in. */
export const HebrewScene: React.FC<P> = ({ tl, t, p }) => {
  const seg = segment(tl, "hebrew");
  const o = windowed(t, seg.start, seg.end - 0.1, 0.25, 0.4);
  if (o <= 0) return null;
  const aramaic = seg.lines.find((l) => l.cue === "aramaic");
  const swap = aramaic ? wordAt(aramaic, /aramaic/, aramaic.start) : Infinity;
  const chips = seg.lines.filter((l) => l.chip);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: o }}>
      <Glyph text={tl.card.hebrew} t={t} at={seg.start + 0.15} out={swap - 0.1} size={230} y={430} color={p.accent} glowColor={p.sunB} family={FONT.hebrew} rtl />
      <Translit text={tl.card.hebrew_translit} t={t} at={seg.start + 0.7} out={swap - 0.1} y={790} p={p} />
      {tl.card.aramaic && <Glyph text={tl.card.aramaic} t={t} at={swap + 0.15} size={200} y={450} color={p.cyan} glowColor={p.grid} family={FONT.hebrew} rtl />}
      {tl.card.aramaic && <Translit text={`${tl.card.aramaic_translit} · aramaic`} t={t} at={swap + 0.6} y={790} p={p} />}
      {chips.map((l, i) => (
        <Chip key={l.id} text={l.chip!} t={t} at={l.start + 0.2} out={chips[i + 1]?.start} y={900} p={p} />
      ))}
    </div>
  );
};

/** Greek, arriving through the Septuagint. */
export const GreekScene: React.FC<P> = ({ tl, t, p }) => {
  const seg = segment(tl, "greek");
  const o = windowed(t, seg.start, seg.end - 0.1, 0.25, 0.4);
  if (o <= 0) return null;
  const gr1 = lineById(tl, "gr1"), gr2 = lineById(tl, "gr2");
  const tSophia = wordAt(gr1, /^sophia/, seg.start + 2);
  const heb = interpolate(t, [seg.start, seg.start + 0.4, tSophia - 0.2, tSophia + 0.3], [0, 1, 1, 0], clamp);
  const hebY = interpolate(t, [tSophia - 0.4, tSophia + 0.3], [470, 300], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  return (
    <div style={{ position: "absolute", inset: 0, opacity: o }}>
      <div style={{ position: "absolute", top: hebY, left: 0, right: 0, textAlign: "center", direction: "rtl", fontFamily: FONT.hebrew, fontSize: 150, color: p.accent, opacity: heb * 0.9, textShadow: glow(p.sunB, 0.7) }}>
        {tl.card.hebrew}
      </div>
      <div style={{ position: "absolute", top: 330, left: 0, right: 0, textAlign: "center", fontFamily: FONT.mono, fontSize: 30, letterSpacing: 8, color: p.dim, opacity: interpolate(t, [tSophia - 0.6, tSophia - 0.2, tSophia + 0.5, tSophia + 0.9], [0, 1, 1, 0], clamp) }}>
        ↓ SEPTUAGINT ↓
      </div>
      <Glyph text={tl.card.greek} t={t} at={tSophia - 0.1} size={210} y={450} color={p.cyan} glowColor={p.grid2} family={FONT.serif} />
      <Translit text={tl.card.greek_translit} t={t} at={tSophia + 0.4} y={790} p={p} />
      {gr1?.chip && <Chip text={gr1.chip} sub="ἀρχὴ σοφίας φόβος κυρίου" t={t} at={tSophia + 0.5} y={900} p={p} />}
      {gr2?.chip && <Chip text={gr2.chip} sub="θεοῦ σοφίαν" t={t} at={gr2.start + 0.2} y={1010} p={p} />}
    </div>
  );
};

/** One line for life, with a quiet motif: a lamp at a crossroads. */
export const EverydayScene: React.FC<P> = ({ tl, t, p }) => {
  const seg = segment(tl, "everyday");
  const o = windowed(t, seg.start, seg.end - 0.1, 0.4, 0.4);
  if (o <= 0) return null;
  const draw = ease(t, seg.start + 0.1, seg.start + 2.2);
  const len = 1400;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: o }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <g fill="none" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - draw)} style={{ filter: `drop-shadow(0 0 10px ${p.accent})` }}>
          <path d="M540 1160 L540 760 M240 1160 L540 900 L840 1160 M540 900 L540 900" stroke={p.grid2} strokeWidth={5} />
          <path d="M540 760 L540 520 M500 520 H580" stroke={p.accent} strokeWidth={6} />
          <path d="M505 520 L520 430 H560 L575 520 Z M520 430 L540 400 L560 430" stroke={p.accent} strokeWidth={5} />
        </g>
        <circle cx={540} cy={478} r={14 + 4 * Math.sin(t * 4)} fill={p.sunA} opacity={draw} style={{ filter: `drop-shadow(0 0 30px ${p.sunA})` }} />
      </svg>
      <div style={{ position: "absolute", top: 320, left: 100, right: 100, textAlign: "center", fontFamily: FONT.serif, fontStyle: "italic", fontSize: 58, lineHeight: 1.3, color: p.text, textShadow: `0 0 24px ${p.skyMid}`, opacity: interpolate(t, [seg.start + 0.6, seg.start + 1.2], [0, 1], clamp) }}>
        the skill of living well
      </div>
    </div>
  );
};

/** The Forge: the word's card flies in through the tunnel, with the hook to the game. */
export const GameScene: React.FC<P> = ({ tl, t, p }) => {
  const seg = segment(tl, "game");
  if (t < seg.start) return null;
  const k = interpolate(t, [seg.start, seg.start + 1.1], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const w = 520;
  const scale = 0.08 + 0.92 * k;
  const rot = (1 - k) * 35;
  const last = seg.lines[seg.lines.length - 1];
  const pill = interpolate(t, [last.start, last.start + 0.4], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: 540 - w / 2, top: 300, width: w, height: w * 1.5, opacity: Math.min(1, k * 2), transform: `perspective(1400px) scale(${scale}) rotateY(${rot}deg) rotateZ(${-rot / 5}deg)`, transformOrigin: "50% 50%", filter: `drop-shadow(0 0 ${30 + 30 * (1 - k)}px ${p.accent}aa)` }}>
        <CardFace card={tl.card} width={w} />
      </div>
      <div style={{ position: "absolute", top: 1122, left: 0, right: 0, textAlign: "center", fontFamily: FONT.display, fontWeight: 900, fontSize: 46, letterSpacing: 6, color: p.cyan, textShadow: glow(p.cyan, 0.5), opacity: interpolate(t, [seg.start + 0.8, seg.start + 1.3], [0, 1], clamp) }}>
        {tl.game.name.toUpperCase()}
      </div>
      <div style={{ position: "absolute", top: 1196, left: 0, right: 0, textAlign: "center", opacity: pill }}>
        <span style={{ display: "inline-block", padding: "12px 30px", borderRadius: 999, background: p.accent, color: "#1a0b2e", fontFamily: FONT.mono, fontWeight: 700, fontSize: 30, letterSpacing: 3 }}>
          {tl.game.url ?? "LINK IN DESCRIPTION"}
        </span>
      </div>
    </div>
  );
};

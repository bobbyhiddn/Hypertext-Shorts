import React from "react";
import { Img, staticFile } from "remotion";
import { FONT } from "../fonts";
import type { Card } from "../types";

// The Towerfall card drawn in code: navy frame, gold trim, parchment, every letter exact.
const NAVY = "#14234a", GOLD = "#d8b25a", PARCH = "#efe2c4", INK = "#1a1410";
const RARITY: Record<string, string> = { COMMON: "#ffffff", UNCOMMON: "#3fae5a", RARE: GOLD, GLORIOUS: "#f08a24" };

const Pips: React.FC<{ n: number }> = ({ n }) => (
  <span>{Array.from({ length: 5 }).map((_, i) => (
    <span key={i} style={{ display: "inline-block", width: 15, height: 15, borderRadius: 99, margin: "0 2px", background: i < n ? NAVY : PARCH, border: `2px solid ${i < n ? GOLD : NAVY}` }} />
  ))}</span>
);

const Pillars: React.FC = () => (
  <svg viewBox="0 0 480 260" width="100%" height="100%">
    <defs>
      <radialGradient id="sky" cx="50%" cy="10%" r="80%">
        <stop offset="0" stopColor="#fff3c4" /><stop offset="0.35" stopColor="#f1c35b" /><stop offset="1" stopColor="#3b2a62" />
      </radialGradient>
    </defs>
    <rect width="480" height="260" fill="url(#sky)" />
    {Array.from({ length: 7 }).map((_, i) => {
      const x = 52 + i * 62, h = 150 + (i === 3 ? 30 : Math.abs(3 - i) * -8);
      return (
        <g key={i}>
          <rect x={x} y={230 - h} width={26} height={h} fill="#f6ead0" stroke="#7a5a26" strokeWidth={2} />
          <rect x={x - 6} y={230 - h - 10} width={38} height={10} fill="#f6ead0" stroke="#7a5a26" strokeWidth={2} />
        </g>
      );
    })}
    <path d="M0 232 Q60 210 120 232 T240 232 T360 232 T480 232 V260 H0Z" fill="#e8e2f4" opacity="0.9" />
  </svg>
);

export const CardFace: React.FC<{ card: Card; width: number }> = ({ card, width }) => {
  if (card.face_src) {
    // the real card, in the shape of its own picture (the current layout is 5:7)
    return <Img src={staticFile(card.face_src)} style={{ width, height: width / (card.face_asp ?? 5 / 7), borderRadius: width * 0.045, display: "block" }} />;
  }
  const s = width / 600;
  return (
    <div style={{ width: 600, height: 900, transform: `scale(${s})`, transformOrigin: "top left", position: "relative" }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 34, background: NAVY, boxShadow: `0 0 0 3px ${GOLD} inset` }} />
      <div style={{ position: "absolute", inset: 22, borderRadius: 20, background: PARCH, border: `2px solid ${GOLD}`, padding: "18px 24px", color: INK, fontFamily: FONT.serif, boxSizing: "border-box" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONT.mono, fontSize: 17, fontWeight: 700, color: NAVY, letterSpacing: 1.5 }}>
          <span>#{card.number} {card.card_type}</span>
          <span>{card.rarity} <span style={{ color: RARITY[card.rarity] ?? GOLD, WebkitTextStroke: `1px ${NAVY}` }}>◆</span></span>
        </div>
        <div style={{ textAlign: "center", fontSize: 52, fontWeight: 600, letterSpacing: 6, color: NAVY, marginTop: 6 }}>{card.word}</div>
        <div style={{ textAlign: "center", fontSize: 15, fontStyle: "italic", lineHeight: 1.3, margin: "2px 10px 10px" }}>{card.gloss}</div>
        <div style={{ height: 250, border: `3px solid ${GOLD}`, outline: `2px solid ${NAVY}`, borderRadius: 6, overflow: "hidden" }}><Pillars /></div>
        <div style={{ display: "flex", justifyContent: "space-around", fontFamily: FONT.mono, fontSize: 13, fontWeight: 700, color: NAVY, margin: "12px 0 8px" }}>
          <span>LORE <Pips n={card.stats.lore} /></span>
          <span>CONTEXT <Pips n={card.stats.context} /></span>
          <span>COMPLEXITY <Pips n={card.stats.complexity} /></span>
        </div>
        <div style={{ border: `2px solid ${NAVY}`, borderRadius: 8, padding: "8px 12px", fontSize: 17, lineHeight: 1.35 }}>
          <div style={{ fontFamily: FONT.mono, fontSize: 13, fontWeight: 700, color: NAVY, letterSpacing: 2 }}>ABILITY</div>
          {card.ability}
        </div>
        <div style={{ display: "flex", marginTop: 10, border: `2px solid ${NAVY}`, borderRadius: 8, overflow: "hidden" }}>
          {[
            { label: "HEB/ARAM", word: card.hebrew, tr: card.hebrew_translit, fam: FONT.hebrew, rtl: true },
            { label: "GREEK", word: card.greek, tr: card.greek_translit, fam: FONT.serif, rtl: false },
          ].map((c, i) => (
            <div key={i} style={{ flex: 1, textAlign: "center", padding: "6px 0 8px", borderLeft: i ? `2px solid ${NAVY}` : undefined }}>
              <div style={{ fontFamily: FONT.mono, fontSize: 12, fontWeight: 700, color: NAVY, letterSpacing: 2 }}>{c.label}</div>
              <div style={{ fontFamily: c.fam, direction: c.rtl ? "rtl" : "ltr", fontSize: 38, color: NAVY, lineHeight: 1.3 }}>{c.word}</div>
              <div style={{ fontFamily: FONT.mono, fontSize: 13, color: INK }}>{c.tr.toLowerCase()}</div>
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", bottom: 10, left: 24, fontFamily: FONT.mono, fontSize: 12, color: NAVY }}>HYPERTEXT: TOWERFALL</div>
      </div>
    </div>
  );
};

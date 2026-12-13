/**
 * Glyph outlines for the words that get drawn on screen (Hebrew, Aramaic, the root, Greek).
 * Taken from the same pinned Noto fonts the page uses, so the drawn letters match the type exactly.
 * Vowel points are centred on their letter, which is how Noto places these marks.
 */
import fs from "node:fs";
import path from "node:path";
import opentype from "opentype.js";

export type Cluster = { ch: string; d: string; marks: string[]; x: number; w: number };
export type Run = { text: string; size: number; width: number; height: number; baseline: number; rtl: boolean; clusters: Cluster[] };

const isMark = (c: string) => /[֑-ׇ̀-ͯ]/.test(c);

function clusters(text: string) {
  const out: string[][] = [];
  for (const c of Array.from(text.normalize("NFC"))) {
    if (isMark(c) && out.length) out[out.length - 1].push(c);
    else out.push([c]);
  }
  return out;
}

/** The font that has this character: the main one, or the fallback (polytonic Greek such as εἰ, εἶ, ἀ lives in Noto's greek-ext file). */
const pick = (font: any, fallback: any, ch: string) => (fallback && font.charToGlyphIndex(ch) === 0 && fallback.charToGlyphIndex(ch) !== 0 ? fallback : font);

export function glyphRun(font: any, text: string, size: number, rtl: boolean, fallback?: any): Run {
  const scale = size / font.unitsPerEm;
  const baseline = Math.round(size * 0.95);
  const cl = clusters(text).map((parts) => {
    const f = pick(font, fallback, parts[0]);
    const g = f.charToGlyph(parts[0]);
    return { parts, g, f, w: (g.advanceWidth ?? 0) * (size / f.unitsPerEm) };
  });
  const width = cl.reduce((a, c) => a + c.w, 0);
  let cursor = rtl ? width : 0;
  const out: Cluster[] = cl.map((c) => {
    const x = rtl ? cursor - c.w : cursor;
    cursor = rtl ? cursor - c.w : cursor + c.w;
    const d = c.g.getPath(x, baseline, size).toPathData(1);
    const bb = c.g.getBoundingBox();
    const baseMid = x + ((bb.x1 + bb.x2) / 2) * (size / c.f.unitsPerEm);
    const marks = c.parts.slice(1).map((m) => {
      const mg = pick(font, fallback, m).charToGlyph(m);
      const mb = mg.getBoundingBox();
      const mx = baseMid - ((mb.x1 + mb.x2) / 2) * scale;
      return mg.getPath(mx, baseline, size).toPathData(1);
    });
    return { ch: c.parts.join(""), d, marks, x, w: c.w };
  });
  return { text, size, width: Math.ceil(width), height: Math.round(size * 1.35), baseline, rtl, clusters: out };
}

/** Every word the episode draws letter by letter. Hebrew and Aramaic use the Hebrew font, Greek the Greek one. */
export function writeGlyphs(root: string, pub: string, words: Record<string, string | undefined>) {
  const fdir = path.join(root, "node_modules/@fontsource");
  const he = opentype.loadSync(path.join(fdir, "noto-serif-hebrew/files/noto-serif-hebrew-hebrew-600-normal.woff"));
  const gr = opentype.loadSync(path.join(fdir, "noto-serif/files/noto-serif-greek-400-normal.woff"));
  const grx = opentype.loadSync(path.join(fdir, "noto-serif/files/noto-serif-greek-ext-400-normal.woff"));
  const runs: Record<string, Run> = {};
  for (const [name, text] of Object.entries(words)) {
    if (!text) continue;
    const hebrew = /[\u0590-\u05ff]/.test(text);
    runs[name] = hebrew ? glyphRun(he, text, 300, true) : glyphRun(gr, text, 300, false, grx);
  }
  fs.writeFileSync(path.join(pub, "glyphs.json"), JSON.stringify(runs));
  return runs;
}

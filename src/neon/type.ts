/** Text as light: words set on a canvas, each with its own brightness, for verses, quotes and signs inside the world. */
import type { Neon, Tex } from "./gl";

export type Run = { text: string; font: string; px: number; color: string; on?: number; rtl?: boolean };
export type Row = { runs: Run[]; gap?: number; align?: "center" };

export const SERIF = '600 % "Noto Serif"', ITALIC = 'italic 400 % "Noto Serif"', HEB = '600 % "Noto Serif Hebrew"', MONO = '700 % "Space Mono"', DISPLAY = '900 % "Orbitron"';
const fnt = (r: Run) => r.font.replace("%", `${r.px}px`);

let cv: HTMLCanvasElement | null = null;
const slots = new Map<string, Tex>();
/** Lay out the rows (each wraps to `width` pixels) and upload the picture. `slot` names the texture to reuse. */
export function setText(n: Neon, slot: string, width: number, rows: Row[]): Tex {
  cv ??= document.createElement("canvas"); const x = cv.getContext("2d")!;
  const placed: { r: Run; x: number; y: number }[] = []; let y = 24;
  for (const row of rows) {
    let line: { r: Run; w: number }[] = [], w = 0; const h = Math.max(...row.runs.map((r) => r.px)) * 1.42;
    const flush = () => {
      if (!line.length) return; const tot = line.reduce((a, l) => a + l.w, 0); const rtl = line[0].r.rtl; let at = (width - tot) / 2 + (rtl ? tot : 0);
      for (const l of line) { if (rtl) at -= l.w; placed.push({ r: l.r, x: at, y: y + h * 0.74 }); if (!rtl) at += l.w; } y += h; line = []; w = 0;
    };
    for (const r of row.runs) { x.font = fnt(r); x.direction = r.rtl ? "rtl" : "ltr"; const rw = x.measureText(r.text + " ").width; if (w + rw > width - 40) flush(); line.push({ r, w: rw }); w += rw; }
    flush(); y += row.gap ?? 0;
  }
  const H = Math.ceil(y + 24); cv.width = width; cv.height = H; x.clearRect(0, 0, width, H); x.textAlign = "left"; x.textBaseline = "alphabetic";
  for (const { r, x: X, y: Y } of placed) {
    const on = r.on ?? 1; if (on <= 0) continue; x.font = fnt(r); x.direction = "ltr"; if (r.rtl) x.direction = "rtl"; x.textAlign = "left"; x.globalAlpha = on;
    x.shadowColor = "rgba(6,0,24,.95)"; x.shadowBlur = r.px * 0.35; x.fillStyle = r.color; x.fillText(r.text, X, Y + (1 - on) * 8); x.fillText(r.text, X, Y + (1 - on) * 8); x.shadowBlur = 0;
  }
  x.globalAlpha = 1; const gl = n.gl; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const t = n.upload(cv, slots.get(slot), false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); slots.set(slot, t); return t;
}

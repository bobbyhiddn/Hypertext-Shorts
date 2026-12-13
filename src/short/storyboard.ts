/**
 * The storyboard as code: where each station sits in the world, and the one continuous
 * camera move that visits them, keyed to the narrator's words. docs/storyboard-001-wisdom.md
 * describes the same shots in prose. Every short uses this file; the words come from its spec.
 */
import { P, resolveKeys, type Key } from "../engine/camera";
import { FLOOR, type Gate } from "../engine/Backdrop";
import type { Line, Plate, Timeline } from "../types";

// ---- where things are in the world (x, y, z)
export const AT = {
  verse: { x: 0, y: -330, z: 0 },
  title: { x: 0, y: -360, z: -1300 },
  word: { x: 0, y: -330, z: -8000 },
  hebrew: { x: 0, y: -330, z: -16000 },
  blueprint: { x: 0, y: FLOOR, z: -17600 },
  ot: { x: -520, y: -330, z: -24000 },
  lxx: { x: 560, y: -330, z: -26200 },
  craft: { x: 60, y: -330, z: -28600 },
  nt: { x: -300, y: -330, z: -30800 },
  heart: { x: 0, y: -60, z: -37000 },
  pillars: { x: 0, y: FLOOR, z: -38600 },
  tower: { x: 0, y: -100, z: -44000 },
};

// ---- timing helpers
export const allLines = (tl: Timeline) => tl.segments.flatMap((s) => s.lines);
export const line = (tl: Timeline, id: string): Line => {
  const l = allLines(tl).find((x) => x.id === id);
  if (!l) throw new Error(`storyboard needs line ${id}`);
  return l;
};
/** When the narrator starts the first word in a line matching re (or the line start). */
export const at = (tl: Timeline, id: string, re?: RegExp, nth = 0) => {
  const l = line(tl, id);
  if (!re) return l.start;
  const hits = l.words.filter((w) => re.test(w.w.toLowerCase().replace(/[^\p{L}]/gu, "")));
  return (hits[nth] ?? hits[0])?.s ?? l.start;
};
export const end = (tl: Timeline, id: string) => line(tl, id).end;
export const seg = (tl: Timeline, id: string) => {
  const s = tl.segments.find((x) => x.id === id);
  if (!s) throw new Error(`storyboard needs segment ${id}`);
  return s;
};

/** Aim the camera from (x,y,z) at a target: returns the yaw and pitch that centre it. */
export function aim(x: number, y: number, z: number, tx: number, ty: number, tz: number) {
  const dx = tx - x, dy = ty - y, dz = tz - z;
  const a = Math.atan(-dx / dz);
  const zz = -dx * Math.sin(a) + dz * Math.cos(a);
  const ry = -a * (180 / Math.PI);
  const rx = -Math.atan(dy / zz) * (180 / Math.PI);
  return { ry, rx };
}

type Shot = { t: number; ease?: Key["ease"]; pos: [number, number, number]; look?: [number, number, number]; rz?: number };
const key = (s: Shot): Key => {
  const [x, y, z] = s.pos;
  const look = s.look ?? [x, y, z - P];
  return { t: s.t, ease: s.ease, x, y, z, rz: s.rz ?? 0, ...aim(x, y, z, ...look) };
};
const front = (a: { x: number; y: number; z: number }, dist = P, dx = 0, dy = 0): [number, number, number] => [a.x + dx, a.y + dy, a.z + dist];
const pt = (a: { x: number; y: number; z: number }): [number, number, number] => [a.x, a.y, a.z];

export function cameraKeys(tl: Timeline) {
  const T = (id: string, re?: RegExp, n = 0) => at(tl, id, re, n);
  const S = (id: string) => line(tl, id).start, E = (id: string) => end(tl, id);
  const warp = tl.warp;
  const v = AT.verse, w = AT.word, h = AT.hebrew, b = AT.blueprint, ht = AT.heart, pl = AT.pillars, tw = AT.tower;
  const shots: Shot[] = [
    // 1. Cold open: Job's question typed into the void; slow push with a little drift.
    { t: 0, pos: front(v, P + 260, -50, 20), look: pt(v), rz: 2 },
    { t: E("ask"), ease: "soft", pos: front(v, P + 180, 30, 10), look: pt(v), rz: -1 },
    // the answer lands under it; settle on "wisdom"
    { t: T("verse", /wisdom/), ease: "soft", pos: front(v, P + 200, 0, 40), look: [v.x, v.y + 40, v.z], rz: 0 },
    // 2. "We've read the text": rise as the sun comes up; the real card back flips in on "now".
    { t: T("intro", /now/), ease: "inOut", pos: [0, -400, 1500], look: [0, -360, -1300] },
    // "...the hypertext": the wordmark lifts off the card toward us; ease in and hold on it (TitleCard.tsx)
    { t: T("intro", /hypertext/), ease: "soft", pos: [0, -410, 1560], look: [0, -380, -1300], rz: -0.6 },
    { t: warp.start, ease: "soft", pos: [0, -420, 1380], look: [0, -410, -1300], rz: 0.4 },
    // 3. The jump: dive through HYPERTEXT and the gates, rolling, arriving at the word.
    { t: (warp.start + warp.end) / 2, ease: "expoIn", pos: [0, -340, -3500], look: [0, -330, -9000], rz: 28 },
    { t: warp.end, ease: "expoOut", pos: front(w, P + 300), look: pt(w), rz: 0 },
    // 4. The word splits into wīs + dōm; drift left then right with the parts.
    { t: T("en1", /wise/), ease: "soft", pos: front(w, P + 160, -200, -30), look: pt(w), rz: -1.5 },
    { t: T("en1", /dom/), ease: "soft", pos: front(w, P + 120, 160, 0), look: pt(w), rz: 1 },
    // 5. The -dom family orbits in depth; pull back to see it all.
    { t: T("en2", /kingdom/), ease: "inOut", pos: front(w, P + 520, -120, -40), look: [w.x, w.y + 40, w.z], rz: -2 },
    { t: T("en2", /doom/), ease: "soft", pos: front(w, P + 620, 160, -20), look: [w.x, w.y + 60, w.z], rz: 1.5 },
    // 6. False friend: push in low on DOMAIN and the broken link.
    { t: T("en3", /domain/), ease: "inOut", pos: front(w, P + 420, 0, 260), look: [w.x, w.y + 300, w.z + 100], rz: 0 },
    { t: E("en3"), ease: "soft", pos: front(w, P + 300, 60, 280), look: [w.x, w.y + 320, w.z + 100], rz: 1 },
    // 7. The turn: back to the whole word, hold while Job's question lands, then through the storm of small words.
    { t: T("en4", /wise/), ease: "inOut", pos: front(w, P + 260), look: pt(w), rz: 0 },
    { t: T("en5", /job/), ease: "soft", pos: front(w, P + 360, -30, 0), look: pt(w), rz: -1 },
    { t: T("en5", /where/), ease: "in", pos: front(w, P - 300, 80, 0), look: [0, -330, w.z - 3000], rz: 0 },
    { t: S("he1") - 0.05, ease: "out", pos: front(h, P + 700), look: pt(h), rz: -14 },
    // 8. Hebrew: the word draws itself, then the three root letters step forward.
    { t: T("he1", /hebrew/), ease: "soft", pos: front(h, P + 360), look: pt(h), rz: 0 },
    { t: T("he1", /roots/), ease: "inOut", pos: front(h, P + 260, 0, 200), look: [h.x, h.y + 200, h.z], rz: 0 },
    { t: E("he1"), ease: "soft", pos: front(h, P + 120, 300, 220), look: [h.x, h.y + 220, h.z + 150], rz: 2 },
    // 9. The family: chakham and chokmah, side by side.
    { t: T("he2", /wise/), ease: "inOut", pos: front(h, P + 300, -40, 0), look: pt(h), rz: -1 },
    { t: E("he2"), ease: "soft", pos: front(h, P + 180, 60, 120), look: [h.x, h.y + 140, h.z], rz: 1 },
    // 10. "God filled Bezalel": crane up and look down at the tabernacle drawn on the floor.
    { t: T("he3", /skill/), ease: "inOut", pos: [b.x + 120, -700, b.z + 2100], look: [b.x, FLOOR, b.z + 200] },
    { t: T("he3", /god/), ease: "inOut", pos: [b.x + 60, -1100, b.z + 1500], look: [b.x, FLOOR, b.z - 100], rz: -2 },
    { t: E("he3"), ease: "soft", pos: [b.x - 140, -1000, b.z + 1250], look: [b.x, FLOOR, b.z - 150], rz: -4 },
    // 11. Aramaic: back down to the word as its ending changes, and light comes down on it.
    { t: T("he4", /aramaic/), ease: "inOut", pos: front(h, P + 300), look: pt(h), rz: 0 },
    { t: T("he4", /gift/), ease: "soft", pos: front(h, P + 200, 0, 60), look: [h.x, h.y - 60, h.z], rz: 0 },
    { t: E("he4"), ease: "soft", pos: front(h, P + 120, 0, 90), look: [h.x, h.y - 120, h.z] },
    // 12. Septuagint: pull out to the Hebrew page, then travel the bridge to the Greek page.
    { t: S("gr1") + 0.2, ease: "inOut", pos: front(AT.ot, P + 520, 260, -100), look: pt(AT.ot) },
    { t: T("gr1", /greek/), ease: "soft", pos: front(AT.ot, P + 180, 340, -60), look: [AT.ot.x + 160, AT.ot.y, AT.ot.z - 300] },
    { t: T("gr1", /sophia/), ease: "inOut", pos: front(AT.lxx, P + 280, -260, -40), look: pt(AT.lxx), rz: -2 },
    // 13. philosophy, and Homer's carpenter.
    { t: T("gr2", /philosophy/), ease: "soft", pos: front(AT.lxx, P + 420, -80, 120), look: [AT.lxx.x, AT.lxx.y + 140, AT.lxx.z], rz: 0 },
    { t: T("gr2", /oldest/), ease: "inOut", pos: front(AT.craft, P + 260, -60, 60), look: [AT.craft.x, AT.craft.y + 60, AT.craft.z], rz: 1.5 },
    { t: E("gr2"), ease: "soft", pos: front(AT.craft, P + 160, 60, 60), look: [AT.craft.x, AT.craft.y + 60, AT.craft.z] },
    // 13b. The pairing: pull back and hold while Bezalel returns beside the carpenter.
    { t: T("gr2b"), ease: "soft", pos: front(AT.craft, P + 480, -40, 60), look: [AT.craft.x, AT.craft.y + 60, AT.craft.z], rz: -1 },
    { t: E("gr2b") + 0.3, ease: "soft", pos: front(AT.craft, P + 560, 0, 60), look: [AT.craft.x, AT.craft.y + 60, AT.craft.z], rz: 0 },
    // 14. Hidden: the vault opens on Colossians 2:3.
    { t: T("gr3", /paul/), ease: "inOut", pos: front(AT.nt, P + 520, 200, 0), look: pt(AT.nt), rz: 2 },
    { t: T("gr3", /treasures/), ease: "soft", pos: front(AT.nt, P + 260, 40, 40), look: [AT.nt.x, AT.nt.y + 40, AT.nt.z] },
    { t: E("gr3"), ease: "soft", pos: front(AT.nt, P + 180, 0, 40), look: [AT.nt.x, AT.nt.y + 40, AT.nt.z] },
    // 15. The Everyday: out onto the floor at dawn; Solomon's heart.
    { t: T("ev1", /solomon/), ease: "inOut", pos: [ht.x, -300, ht.z + 2300], look: [ht.x, ht.y - 60, ht.z], rz: -5 },
    { t: T("ev1", /heart/), ease: "soft", pos: [ht.x - 60, -260, ht.z + 1600], look: [ht.x, ht.y - 40, ht.z] },
    { t: E("ev1"), ease: "soft", pos: [ht.x + 60, -240, ht.z + 1350], look: [ht.x, ht.y - 40, ht.z], rz: 1 },
    // 16. The skill of living well: past the heart to the seven pillars and their lintel.
    { t: T("ev2", /skill/), ease: "inOut", pos: [pl.x - 100, -420, pl.z + 2100], look: [pl.x, -200, pl.z] },
    { t: E("ev2"), ease: "soft", pos: [pl.x + 60, -520, pl.z + 1750], look: [pl.x, -300, pl.z], rz: 1.5 },
    // 17. The Forge: fly past the pillars to the Tower of cards.
    { t: T("gm1", /card/), ease: "inOut", pos: [tw.x + 380, -300, tw.z + 2000], look: [tw.x, tw.y, tw.z] },
    { t: T("gm1", /look/), ease: "soft", pos: [tw.x - 220, -260, tw.z + 1750], look: [tw.x, tw.y - 50, tw.z] },
    { t: T("gm1", /keep/), ease: "soft", pos: [tw.x, -200, tw.z + 1550], look: [tw.x, tw.y - 20, tw.z], rz: 0 },
    // 18. End card.
    { t: T("gm2", /find/), ease: "inOut", pos: [tw.x, -180, tw.z + 1350], look: [tw.x, -180, tw.z] },
    { t: tl.duration, ease: "soft", pos: [tw.x, -180, tw.z + 1290], look: [tw.x, -180, tw.z] },
  ];
  return resolveKeys(shots.map(key));
}

/** Ring gates along the dives. */
export function gates(tl: Timeline, accent: string, cyan: string, grid: string): Gate[] {
  const out: Gate[] = [];
  for (let i = 0; i < 6; i++) out.push({ x: 0, y: -340, z: -1900 - i * 900, r: 520 - i * 10, color: i % 2 ? cyan : grid, opacity: 1, sides: 0 });
  for (let i = 0; i < 7; i++) out.push({ x: 0, y: -330, z: AT.word.z - 2200 - i * 760, r: 560, color: i % 2 ? accent : cyan, opacity: 1, sides: 6, spin: i * 0.18 });
  for (let i = 0; i < 4; i++) out.push({ x: 0, y: -330, z: AT.hebrew.z - 3600 - i * 900, r: 700, color: cyan, opacity: 0.8, sides: 6, spin: i * 0.3 });
  for (let i = 0; i < 4; i++) out.push({ x: -150, y: -300, z: AT.nt.z - 2200 - i * 800, r: 640, color: i % 2 ? accent : grid, opacity: 0.9, sides: 0 });
  return out;
}

/** Sound cues that belong to the picture (the build makes the files). */
export function sfx(tl: Timeline) {
  const T = (id: string, re?: RegExp, n = 0) => at(tl, id, re, n);
  const S = (id: string) => line(tl, id).start;
  const cues: { src: string; at: number; gain: number }[] = [{ src: "sting.wav", at: 0, gain: 0.3 }];
  for (const id of ["ask", "verse"]) for (const wd of line(tl, id).words) {
    const c = wd.w.toLowerCase().replace(/[^a-z]/g, "");
    if (c === tl.verse.highlight.toLowerCase()) cues.push({ src: id === "verse" ? "crush.wav" : "pop.wav", at: wd.s, gain: id === "verse" ? 0.6 : 0.35 });
    else if (["fear", "lord", "where", "understanding", "behold"].includes(c)) cues.push({ src: "pop.wav", at: wd.s, gain: 0.25 });
  }
  cues.push({ src: "whoosh.wav", at: tl.warp.start - 0.2, gain: 0.75 });
  cues.push({ src: "pop.wav", at: T("en1", /wise/), gain: 0.3 });
  cues.push({ src: "pop.wav", at: T("en1", /dom/), gain: 0.3 });
  for (const re of [/kingdom/, /freedom/, /doom/, /deem/]) cues.push({ src: "pop.wav", at: T("en2", re), gain: 0.22 });
  cues.push({ src: "crush.wav", at: T("en3", /false/), gain: 0.35 });
  cues.push({ src: "whoosh.wav", at: T("en5", /where/), gain: 0.45 });
  for (const re of [/^chet/, /kaf/, /mem/]) cues.push({ src: "pop.wav", at: T("he1", re), gain: 0.28 });
  cues.push({ src: "whoosh.wav", at: T("he3", /skill/) - 0.4, gain: 0.3 });
  cues.push({ src: "whoosh.wav", at: S("gr1") - 0.2, gain: 0.4 });
  cues.push({ src: "whoosh.wav", at: T("gr3", /paul/) - 0.4, gain: 0.35 });
  cues.push({ src: "whoosh.wav", at: S("ev1") - 0.4, gain: 0.5 });
  cues.push({ src: "whoosh.wav", at: S("gm1") - 0.4, gain: 0.45 });
  for (const s of tl.segments.slice(1)) cues.push({ src: "pop.wav", at: s.start, gain: 0.2 });
  return cues;
}

/** When an illustration plate shows: from its word (or line start) until the next idea starts. */
/** A plate is fully up for at least this long (it also takes 0.55 s to rise and 0.45 s to sink). */
export const PLATE_MIN = 3.5;
function rawPlate(tl: Timeline, pl: Plate) {
  const word = (w?: string) => (w ? new RegExp(`^${w.toLowerCase()}`) : undefined);
  const start = at(tl, pl.line, word(pl.from)) - 0.15;
  let end = line(tl, pl.line).end + 0.3;
  if (pl.until) {
    const [id, w] = pl.until.split(":");
    // `until: <its own line>` means through that line; `until: <a later line>` means until it starts
    if (w || id !== pl.line) end = at(tl, id, word(w)) - 0.05;
  }
  return { start, end };
}
export function plateTimes(tl: Timeline, pl: Plate) {
  const { start, end } = rawPlate(tl, pl);
  if (end >= start + PLATE_MIN) return { start, end };
  // too short to see: hold it longer, but not into the next plate of the same kind
  const band = pl.place ?? "upper";
  const next = (tl.illustrations ?? [])
    .filter((x) => x !== pl && (x.place ?? "upper") === band)
    .map((x) => rawPlate(tl, x).start)
    .filter((s) => s > start)
    .sort((a, b) => a - b)[0];
  const cap = next === undefined ? Infinity : next - 0.1;
  return { start, end: Math.max(end, start + 1.5, Math.min(start + PLATE_MIN, cap)) };
}

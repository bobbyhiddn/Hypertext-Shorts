/**
 * Episode 004, Deep: its world, drawn by the neon renderer (src/neon). One camera move: over a night sea,
 * down through the surface into a trench that never ends, and back up into the sunrise. Every time comes from
 * the narrator's words, so a new take re-times everything. docs/storyboard-004-deep.md is the prose.
 *
 * Things in the trench are placed with spot(): "at this moment, stand here on the screen, this far away", so
 * the layout stays right however fast the camera is falling. All text and pictures keep above y 1250 on
 * screen; captions sit at 1300 to 1500; YouTube's own title and buttons cover what is below that.
 */
import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { camAt } from "../engine/camera";
import { Stage } from "../engine/Stage";
import { clamp } from "../lib";
import { camera, COL, easeIn, easeIO, easeOut, lerp, sat, smooth, type Air, type CamKey, type Neon, type Tex, type V3 } from "../neon/gl";
import { NeonCaptions } from "../neon/NeonCaptions";
import { NeonStage } from "../neon/NeonStage";
import { DISPLAY, HEB, ITALIC, MONO, SERIF, setText, type Row, type Run } from "../neon/type";
import { PALETTES } from "../theme";
import type { Plate, Timeline } from "../types";
import { EndCard } from "./EndCard";
import { Sound, type Cue } from "./Sound";
import { TitleCard } from "./TitleCard";
import { at, cameraKeys, line } from "./storyboard";

const { CY, MG, GO, red: RED } = COL;
const GOLD = "#ffd66e", CYAN = "#8ff4ff", PALE = "#fdf6ff", ROSE = "#ff9ad8";
const BPM = 95, SURFACE_DEPTH = 660;
const FLOOR_Y = -418;

/** The moments of the episode, all read off the narration. */
function beats(tl: Timeline) {
  const T = (id: string, re?: RegExp, n = 0) => at(tl, id, re, n), S = (id: string) => line(tl, id).start, E = (id: string) => line(tl, id).end;
  const plunge = E("en4") + 0.95, breach = T("gr6", /^out$/, 1) + 0.12;
  return { T, S, E, plunge, breach, dark: T("en4", /^only$/), w0: tl.warp.start, w1: tl.warp.end };
}
type B = ReturnType<typeof beats>;

function path(b: B, dur: number): CamKey[] {
  const { T, S, E } = b;
  return [
    // over the sea
    { t: 0, x: -5, y: 3.4, z: 178, pitch: 7, yaw: -3, roll: -1.6, fov: 58 },
    { t: E("ask"), x: -1, y: 3, z: 169, pitch: 7, yaw: 0, roll: 0.6 },
    { t: S("verse") + 0.9, x: 0.5, y: 2.6, z: 119, pitch: 7, yaw: 0.5, roll: 0 },
    { t: E("verse"), x: 1.5, y: 2.4, z: 112, pitch: 7, yaw: -0.5, roll: -0.6 },
    { t: b.w0, x: 0, y: 2.6, z: 103, pitch: 4, yaw: 0, roll: 0, fov: 60 },
    { t: (b.w0 + b.w1) / 2, z: 88, y: 2.2, roll: 5, fov: 84 },
    { t: b.w1 + 0.1, x: -2.6, y: 1.7, z: 60, pitch: 2.6, yaw: -3, roll: -1.8, fov: 60 },
    { t: E("en1"), x: 0.4, y: 2.3, z: 51, pitch: 2.8, yaw: 0.6, roll: 0.6, fov: 58 },
    { t: T("en2", /dive/), x: 3.4, y: 3.2, z: 52, pitch: 3.4, yaw: 3.4, roll: -0.8 },
    { t: T("en2", /^th$/), x: -3, y: 3.4, z: 54, pitch: 5, yaw: -3, roll: 0.8 },
    { t: E("en2"), x: 0.3, y: 2.8, z: 60, pitch: 3, yaw: 0.4, roll: 0 },
    { t: T("en3", /false/), x: -4, y: 4.2, z: 55, pitch: 7.5, yaw: -4, roll: -2.5, fov: 60 },
    { t: E("en3"), x: -1.5, y: 6.5, z: 47, pitch: 6.5, yaw: -1.5, roll: -1, fov: 60 },
    { t: T("en4", /measure/), x: 0.6, y: 3.0, z: 45, pitch: 3.4, yaw: 0, roll: 0.6, fov: 58 },
    { t: E("en4"), x: 0, y: 4.2, z: 41, pitch: -3, yaw: 0, roll: 0, fov: 59 },
    // over the edge and through the surface
    { t: b.plunge - 0.32, x: 0, y: 8, z: 33, pitch: -30, fov: 64 },
    { t: b.plunge, x: 0, y: 0, z: 29, pitch: -50, roll: 2, fov: 74 },
    { t: S("he1") + 0.5, x: 0, y: -23, z: 26, pitch: -22, roll: 0.5, fov: 64 },
    { t: T("he1", /tehom/) + 0.6, y: -32, z: 24, pitch: -12, roll: -1, fov: 60 },
    { t: T("he1", /flood/) - 0.2, y: -41, z: 23, pitch: -14, roll: 0.5 },
    { t: T("he1", /flood/) + 1.1, y: -62, z: 23, pitch: -10, roll: 1.5 },
    { t: E("he1") + 0.5, y: -68, z: 22, pitch: -7, roll: 0 },
    // Tiamat
    { t: T("he2", /cousin/) + 0.1, y: -108, x: -1, z: 25, pitch: -10, yaw: 2, roll: -2, fov: 62 },
    { t: T("he2", /goddess/), y: -121, x: 1.2, z: 24, pitch: -3, yaw: -2, roll: 1.5, fov: 60 },
    { t: E("he2"), y: -128, x: 0, z: 25, pitch: -5, yaw: 0, roll: 0 },
    // stillness
    { t: S("he3") + 0.2, y: -130.5, z: 25, pitch: -2, roll: 0, fov: 60 },
    { t: T("he3", /spirit/), y: -131.5, z: 25, pitch: 6 },
    { t: E("he3") + 0.8, y: -133, z: 25, pitch: 10, fov: 58 },
    // the well
    { t: T("he4", /amoq/), y: -176, z: 23, pitch: -16, roll: -1, fov: 62 },
    { t: T("he4", /^or$/), y: -186, z: 22, pitch: -13, roll: 1 },
    { t: T("he4", /daniel/), y: -206, z: 22, pitch: -12, roll: 0 },
    { t: T("he4", /amiqata/) + 0.4, y: -232, z: 22, pitch: -12, roll: -1, fov: 60 },
    { t: E("he4"), y: -240, z: 22, pitch: -9, roll: 0 },
    // the old man looks up, and we keep falling
    { t: S("he5") + 0.6, y: -286, z: 23, pitch: -7, roll: 1, fov: 60 },
    { t: T("he5", /^you$/), y: -297, z: 23, pitch: -1 },
    { t: T("he5", /^depths$/), y: -303, z: 23, pitch: 9, roll: -0.8 },
    { t: E("he5") + 0.3, y: -309, z: 23, pitch: 3, roll: 0 },
    // the floor, and no floor
    { t: T("gr1", /abyssos/), y: -372, z: 24, pitch: -16, roll: 1, fov: 64 },
    { t: T("gr1", /bottom/), y: -401, z: 24, pitch: -20, roll: -0.6, fov: 62 },
    { t: S("gr2"), y: -403, z: 23.5, pitch: -21, roll: 0 },
    { t: T("gr2", /^no$/) + 0.5, y: -404.5, z: 23, pitch: -24, roll: 1, fov: 63 },
    { t: E("gr2") + 0.75, y: -415, z: 22, pitch: -32, roll: -2, fov: 68 },
    // the net and the lake
    { t: T("gr3", /bathos/) - 0.2, y: -486, z: 23, pitch: -9, roll: 1, fov: 62 },
    { t: T("gr3", /reach/), y: -495, z: 24, pitch: -4, roll: -0.8, fov: 60 },
    { t: T("gr3", /lake/), y: -520, z: 24, pitch: -8, roll: 0.6 },
    { t: T("gr3", /^not$/), y: -527, z: 24, pitch: -8, roll: -0.6 },
    { t: E("gr3"), y: -540, z: 24, pitch: -16, roll: 0.5, fov: 62 },
    // who will descend
    { t: S("gr4") + 0.8, y: -582, z: 24, pitch: -5, roll: 0, fov: 60 },
    { t: E("gr4"), y: -593, z: 24, pitch: -4 },
    { t: T("gr5", /^down$/), y: -622, z: 24, pitch: -14, roll: 0.6 },
    { t: T("gr5", /^floor$/), y: -632, z: 24, pitch: -17, roll: 0, fov: 60 },
    { t: T("gr5", /^god$/), y: -634.5, z: 24, pitch: -13 },
    { t: E("gr5") + 0.5, y: -633, z: 24, pitch: 16, roll: 0, fov: 62 },
    // the climb
    { t: T("gr6", /anago/), y: -612, z: 24, pitch: 18, roll: -1, fov: 64 },
    { t: T("gr6", /psalm/), y: -556, pitch: 20, roll: 1.5, fov: 66 },
    { t: T("gr6", /^put$/), y: -478, pitch: 22, roll: -1.5, fov: 68 },
    { t: T("gr6", /^the$/, 1), y: -392, pitch: 24, roll: 1.5, fov: 70 },
    { t: T("gr6", /sends/), y: -190, z: 25, pitch: 40, roll: -3, fov: 80 },
    { t: b.breach, y: 0, z: 34, pitch: 52, roll: 3, fov: 84 },
    { t: b.breach + 0.75, x: 0, y: 8.5, z: 44, pitch: -2, roll: 0, fov: 70 },
    // the surface again, at sunrise
    { t: S("ev1") + 0.6, x: -1.4, y: 2.3, z: 47, pitch: 3.2, yaw: -0.8, fov: 59 },
    { t: E("ev1"), x: 1, y: 2.0, z: 44, pitch: 3.2, yaw: 0.6, fov: 58 },
    { t: T("ev2", /deeper/), x: 0, y: 3.2, z: 41, pitch: 2.4, yaw: 0 },
    { t: E("ev2"), x: 0, y: 3.4, z: 37, pitch: 2.2 },
    { t: E("ev3") + 1.2, x: 0, y: 3.8, z: 33, pitch: 2.4 },
    // on to the Tower
    { t: S("gm1") + 0.9, x: 0, y: 7, z: -30, pitch: 3, yaw: 0, roll: 0, fov: 60 },
    { t: T("gm1", /bottom/), x: -4, y: 4.4, z: -52, pitch: 7, yaw: -4, roll: -1, fov: 60 },
    { t: T("gm1", /keep/), x: 2, y: 5.4, z: -55, pitch: 5, yaw: 2, roll: 0.6 },
    { t: S("gm2"), x: 0, y: 5.6, z: -57, pitch: 4, yaw: 0, roll: 0, fov: 58 },
    { t: dur, x: 0, y: 5.8, z: -59, pitch: 4 },
  ];
}

const words = (s: string) => s.split(/\s+/).filter(Boolean);
const strip = (s: string) => s.toLowerCase().replace(/[^\p{L}]/gu, "");
const boat = (n: Neon) => n.shape("boat", 900, 760, (x) => {
  const poly = (...p: [number, number][]) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
  const all = () => { poly([70, 520], [250, 560], [650, 560], [850, 490], [760, 690], [200, 690]); x.fillRect(446, 90, 16, 470); poly([476, 110], [476, 500], [760, 470]); poly([432, 150], [432, 500], [250, 480]); x.beginPath(); x.arc(214, 448, 18, 0, 7); x.fill(); poly([190, 470], [240, 470], [256, 560], [176, 560]); poly([116, 304], [124, 298], [304, 556], [296, 562]); };
  all(); x.globalCompositeOperation = "source-atop"; x.strokeStyle = "#ff0"; x.lineWidth = 9; x.lineJoin = "round";
  for (const p of [[[70, 520], [250, 560], [650, 560], [850, 490], [760, 690], [200, 690]], [[476, 110], [476, 500], [760, 470]], [[432, 150], [432, 500], [250, 480]]] as [number, number][][]) { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.stroke(); }
});

export const DeepShort: React.FC<{ timeline: Timeline }> = ({ timeline: tl }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig(), t = frame / fps;
  const p = PALETTES[tl.look.palette] ?? PALETTES.gilt;
  const b = useMemo(() => beats(tl), [tl]), cam = useMemo(() => camera(path(b, tl.duration)), [b, tl]);
  const titleKeys = useMemo(() => cameraKeys(titleTimeline(tl)), [tl]);
  const { T, S, E } = b;
  const c = cam(t), before = cam(t - 1 / fps), after = cam(t + 1 / fps);
  const speed = (Math.hypot(after.x - before.x, after.y - before.y, after.z - before.z) * fps) / 2;
  const { plunge, breach } = b, under = c.y < 0;

  /** The world point that sits at screen (sx, sy), d metres away, at time tm. */
  const spot = (tm: number, sx: number, sy: number, d: number): V3 => {
    const k = cam(tm), f = Math.tan((k.fov * Math.PI) / 360) / 960; let x = (sx - 540) * f * d, y = (960 - sy) * f * d, z = -d; const R = Math.PI / 180;
    const rot = (a: number, u: number, v: number): [number, number] => [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)];
    [x, y] = rot(k.roll * R, x, y); [y, z] = rot(k.pitch * R, y, z); [z, x] = rot(k.yaw * R, z, x); return [x + k.x, y + k.y, z + k.z];
  };
  /** Metres that `px` pixels cover at distance d. */
  const wide = (tm: number, px: number, d: number) => px * (Math.tan((cam(tm).fov * Math.PI) / 360) / 960) * d;
  const ride = (q: V3, tm: number, k: number): V3 => { const a = cam(tm); return [q[0], q[1] + (c.y - a.y) * k, q[2] + (c.z - a.z) * k]; };
  /** Once a verse is up, it moves back with the camera, so it is never cropped as we fly on. */
  const hold = (q: V3, tm: number): V3 => (t > tm ? ride(q, tm, 0.85) : q);
  const win = (a: number, z: number, fi = 0.5, fo = 0.5) => Math.min(smooth(t, a, a + fi), 1 - smooth(t, z - fo, z));

  // ---- the air: dark at first, sunset for English, sunrise after the climb
  const beatT = tl.warp.start, ph = ((((t - beatT) * BPM) / 60) % 1 + 1) % 1;
  const dawn = smooth(t, breach - 0.4, breach + 1.4), spirit = T("ask", /spirit/);
  const lx = lerp(-26, 16, smooth(t, spirit - 0.4, E("ask") + 0.8));
  const below = t < breach ? smooth(t, S("gr5") + 0.4, T("gr5", /floor/)) * 0.5 * (1 - smooth(t, T("gr5", /brought/) + 0.5, E("gr5") + 0.9)) : 0;
  const steep = easeOut((t - S("en3") + 0.35) / 1.1) * (1 - easeIn((t - E("en3") - 0.1) / 0.7));
  const splash = (word: RegExp) => T("en2", word) + 1.0;
  const air: Air = {
    t, cam: c, beat: Math.exp(-ph * 5), deep: SURFACE_DEPTH, swell: 1,
    day: dawn * lerp(1, 0.82, smooth(t, S("gm1"), S("gm1") + 2)),
    sunY: under || t > breach - 0.5 ? 0.185 : lerp(-0.26, 0.055, smooth(t, E("ask") - 0.6, S("intro") + 0.5)),
    dim: t < S("intro") ? 0.62 * (1 - smooth(t, E("ask") - 0.3, E("verse"))) : Math.max(smooth(t, b.dark, E("en4")) * 0.72 * (1 - smooth(t, plunge, plunge + 0.8)), 0),
    light: [lx, 128, 13, 1.05 * win(spirit - 0.5, S("verse") + 0.7, 0.9, 0.8)],
    peak: [2.5, -12, 11, 17 * steep],
    shaft: win(T("he3", /spirit/) - 0.2, T("he4", /amoq/), 1.4, 1) * 0.3 + win(T("he5", /prays/), E("he5"), 0.9, 0.8) * -0.32 + smooth(t, T("gr6", /anago/), T("gr6", /sends/)) * 0.5 * (t < breach ? 1 : 0),
    below, dust: t > E("gr5") && t < breach ? -4 : 1,
    open: t < S("he5") ? [-212, 13, 52] : t < S("gr2") ? [-300, 3, 30] : [-500, 4, 60],
    ripples: [
      ...(t < S("en3") ? [[-7, 5, splash(/dive/), 1], [7, 5, splash(/dip/), 1]] : []),
      ...(t > breach && t < S("gm1") ? [[0, 30, breach, 2.2]] : []),
      ...(t > S("gm1") ? [[0, -95, T("gm1", /^rest$/) + 1.1, 1.4]] : []),
    ] as [number, number, number, number][],
    shelf: smooth(t, b.w0, b.w1), caption: Math.max(0, ...tl.segments.flatMap((s) => s.lines).filter((l) => !l.quote).map((l) => win(l.start - 0.4, l.end + 0.5, 0.35, 0.35))),
    smear: Math.min(1.25, Math.max(0, (speed - 26) / 62)) * (t < b.w0 || t > b.w1 + 0.3 ? 1 : 0.9),
    flash: 0.9 * Math.exp(-Math.abs(t - b.w1) * 8) + 0.95 * Math.exp(-Math.abs(t - plunge) * 9) + 1.0 * Math.exp(-Math.abs(t - breach) * 7) + 0.5 * win(T("he2", /kills/) - 0.03, T("he2", /kills/) + 0.3, 0.03, 0.27),
    flashCol: t > breach - 0.6 && t < breach + 1 ? [1, 0.86, 0.66] : [0.55, 0.95, 1], fade: smooth(t, 0, 0.7) * (1 - smooth(t, tl.duration - 0.45, tl.duration)),
  };

  const draw = (n: Neon, tex: Record<string, Tex>) => {
    const g = (s: string, box?: string) => n.glyph(s, DISPLAY, { box: box ?? "DEPTH", edge: 8 }), he = (s: string, box: string) => n.glyph(s, HEB, { box, rtl: true }), gk = (s: string, box?: string) => n.glyph(s, SERIF, { box });
    const above = !under;
    // ===== the sea
    if (above && t < plunge) {
      const H = 8.3, set = (w: string) => { const a = [...w].map((ch) => ({ ch, w: g(ch).ink * H + 0.62 })), tot = a.reduce((s, q) => s + q.w, 0); let x = -tot / 2; return a.map((q) => { const o = x + q.w / 2; x += q.w; return { ...q, x: o }; }); };
      const chrome = { cA: [1, 0.5, 0.86] as V3, cB: [0.3, 0.2, 1] as V3, cE: CY, depth: 2.4, n: 18 };
      const bob = 0.16 * Math.sin(t * 1.1), up = easeOut((t - b.w1 + 0.5) / 0.7);
      const toDepth = easeIO((t - T("en2", /^deep$/, 1) - 0.35) / 0.75), th = T("en2", /^th$/), drop = easeOut((t - th) / 0.6), gone = easeIn((t - S("en3") + 0.5) / 0.6);
      if (t > b.w0 && t < S("en3") + 0.4) {
        const from = set("DEEP"), to = set("DEPTH"), y = 2.45 + bob - (1 - up) * 10 - gone * 11;
        const L = [[0, 0], [1, 1], [2, -1], [3, 2]] as const;
        for (const [i, j] of L) {
          const sink = j < 0 ? easeIn(toDepth) * 12 : 0;
          n.letter(g(from[i].ch), [j < 0 ? from[i].x : lerp(from[i].x, to[j].x, toDepth), y - sink, 0], H, { ...chrome, rz: 1.1 * Math.sin(t * 0.8 + i * 0.5), rx: j < 0 ? -toDepth * 30 : 0 });
        }
        if (t > th) for (const j of [3, 4]) { const hang = lerp(24, 11.6, drop), land = easeOut(toDepth); n.letter(g(to[j].ch), [to[j].x + (1 - toDepth) * (j === 3 ? -5.2 : -7.4), lerp(hang, y, land), lerp(2, 0, land)], H * lerp(0.72, 1, land), { ...chrome, cA: [1, 0.85, 0.5], cB: [1, 0.4, 0.2], cE: GO, rz: 2 * Math.sin(t * 1.4 + j) * (1 - land) }); }
        // DIVE and DIP jump off the word into the water
        for (const [w, re, x0, x1] of [["DIVE", /dive/, -3, -7], ["DIP", /dip/, 3, 7]] as const) { const a = T("en2", re) - 0.05, s = t - a; if (s > 0 && s < 2.2) n.letter(g(w), [lerp(x0, x1, sat(s / 1.05)), 7.2 + 9.4 * s - 15.6 * s * s, 5], 3.7, { cA: [0.5, 0.95, 1], cB: [0.2, 0.2, 1], cE: MG, rz: (x1 > 0 ? -1 : 1) * Math.max(0, s - 0.35) * 70, depth: 1, n: 10 }); }
      }
      // STEEP climbs a cliff that the sea pushes up
      if (steep > 0.01 && t > S("en3") - 0.5) {
        const f = T("en3", /false/), hot = t > f ? 1 : 0, flick = hot && t < f + 0.5 ? (Math.sin(t * 90) > 0 ? 1 : 0.35) : 1;
        [..."STEEP"].forEach((ch, i) => { const k = easeOut((t - S("en3") + 0.25 - i * 0.09) / 0.7); n.letter(g(ch), [-10.6 + i * 4.3, -5 + (9.4 + i * 2.75) * k * steep, 1.5], 6.2, { cA: hot ? [1, 0.45, 0.5] : [1, 0.5, 0.86], cB: hot ? [0.6, 0.05, 0.2] : [0.3, 0.2, 1], cE: hot ? RED : CY, amt: flick, skew: 0.42, depth: 1.8 }); });
      }
      // the boat, and the line it lets down to measure the depth
      const en4 = S("en4") - 0.3, bx = -8.4, by = 1.9 + 0.25 * Math.sin(t * 1.5);
      if (t > S("verse") - 0.5 && t < S("intro") + 1) n.letter(boat(n), [9 - (t - S("verse")) * 0.5, 1.9 + 0.25 * Math.sin(t * 1.4), 66], 5.4, { cA: [0.1, 0.03, 0.22], cB: [0.1, 0.03, 0.22], cE: [1, 0.62, 0.45], depth: 0.4, n: 3, chrome: 0, rz: 2.4 * Math.sin(t * 1.1) });
      if (t > en4) {
        n.letter(boat(n), [bx + 0.9 - (1 - easeOut((t - en4) / 1.4)) * 14, by, 8], 5.6, { cA: [0.1, 0.03, 0.22], cB: [0.1, 0.03, 0.22], cE: [1, 0.62, 0.45], depth: 0.4, n: 3, chrome: 0, rz: 2 * Math.sin(t * 1.2) });
        const k = easeOut((t - en4) / 1), sk = easeIn((t - b.dark - 0.1) / 1.6);
        set("DEEP").forEach((q, i) => n.letter(g(q.ch), [q.x + 1.2, 2.45 + bob - (1 - k) * 10 - sk * 13, -6], H, { ...chrome, rx: -sk * 14, rz: 1.1 * Math.sin(t * 0.8 + i * 0.5) }));
      }
    }
    // ===== sunrise
    if (above && t > breach - 0.2) {
      const r = easeOut((t - S("ev2") + 0.5) / 1.7), leave = easeIn((t - S("gm1") + 1.5) / 0.95);
      if (r > 0 && leave < 1) n.letter(gk("ἀνάγω"), [0, -8 + r * 16.4 - leave * 20, -6], 8.4, { cA: [1, 0.8, 0.42], cB: [1, 0.25, 0.45], cE: [1, 0.9, 0.55], depth: 2, n: 18, rx: (1 - r) * 20 });
      if (t < S("gm1") + 1.4) { const go = easeIO((t - S("ev3") + 0.1) / 2.6); n.letter(boat(n), [lerp(-13 + Math.max(0, t - S("ev2")) * 0.9, 1.5, go), 2.3 + 0.32 * Math.sin(t * 1.5), -30 - go * 62], 6.6, { cA: [0.1, 0.03, 0.22], cB: [0.1, 0.03, 0.22], cE: [1, 0.62, 0.45], depth: 0.5, n: 4, chrome: 0, rz: 2.5 * Math.sin(t * 1.2) }); }
      if (t > S("gm1") - 0.6 && tex.back) tower(n, tex);
    }
    // ===== the trench
    if (under) {
      const deepWord = (letters: string[], box: string, tm: number, sy: number, h: number, d: number, o: { gap?: number; cols?: V3[]; until: number; from: number; spread?: number; ride?: number }) => {
        // letters hung at different depths that line up as you reach them
        if (t < o.from || t > o.until) return; const a = letters.map((ch) => ({ ch, w: he(ch, box).ink * h + (o.gap ?? 0.18) })), tot = a.reduce((s, q) => s + q.w, 0); let x = tot / 2; const per = 540 / wide(tm, 540, d);
        a.forEach((q, i) => { const cx = x - q.w / 2; x -= q.w; const dz = [-4, 3, -1, 5, -3, 4, 0][i % 7] * (o.spread ?? 1), ap = easeOut((t - o.from - i * Math.min(0.13, 0.55 / letters.length)) / 0.7); if (ap <= 0) return; const dd = d + dz + (1 - ap) * 55;
          const P = ride(spot(tm, 540 + cx * per, sy, dd), tm, o.ride ?? 0); n.letter(he(q.ch, box), P, (h * dd) / d, { cA: [0.55, 0.95, 1], cB: [0.25, 0.18, 0.95], cE: (o.cols ?? [CY, MG])[i % (o.cols ?? [0, 0]).length] as V3, amt: (0.25 + ap * 0.85), depth: 1.4, n: 12, ry: (1 - ap) * 50 + 3 * Math.sin(t + i) }); });
      };
      if (t < S("he2")) deepWord(["תְּ", "ה", "וֹ", "ם"], "תְּהוֹם", T("he1", /tehom/) + 1.3, 640, 7.6, 25, { from: T("he1", /tehom/) - 0.45, until: S("he2"), ride: 0.55 });
      // Tiamat: the neon goddess, switched off when Genesis speaks
      const tia = T("he2", /tiamat/), off = T("he3", /^no$/);
      if (t > S("he2") - 0.3 && t < T("he4", /second/)) {
        const fl = t < off ? 1 : t < off + 0.75 ? (Math.sin(t * 47) + Math.sin(t * 83) > 0.2 ? 0.85 : 0.08) * (1 - (t - off) / 0.9) : 0, cut = smooth(t, T("he2", /kills/), T("he2", /kills/) + 0.12) * 0.35 * (1 - smooth(t, T("he2", /kills/) + 0.12, T("he2", /kills/) + 0.7));
        const drop = easeIn((t - off - 0.7) / 1.5), sq = spot(tia + 1.6, 540, 900, 46); // dead, it sinks out of sight
        if (drop < 1) n.serpent([sq[0], sq[1] - drop * 75, sq[2]], easeIO((t - S("he2") - 0.2) / 2.8) * 1.05, Math.max(0.02, fl - cut));
        const tq = spot(tia + 1.8, 530, 1000, 27); if (t > tia - 0.1 && drop < 1) n.letter(g("TIAMAT", "TIAMAT"), [tq[0], tq[1] - drop * 40, tq[2]], 2.6, { rz: -drop * 14, rx: -drop * 40, cA: [1, 0.82, 0.45], cB: [0.1, 0.3, 0.9], cE: fl > 0.3 ? GO : [0.2, 0.15, 0.3], amt: 0.12 + fl * 0.95 * easeOut((t - tia + 0.1) / 0.4), depth: 1, n: 10 });
      }
      if (t > T("he3", /hovers/) - 0.3 && t < T("he4", /amoq/) + 0.3) deepWord(["מְ", "רַ", "חֶ", "פֶ", "ת"], "מְרַחֶפֶת", E("he3"), 620, 5.0, 27, { from: T("he3", /hovers/) - 0.25, until: T("he4", /amoq/) + 0.3, cols: [GO, [1, 0.95, 0.8]], gap: 0.12 });
      // the well
      const am = T("he4", /amoq/), topY = cam(T("he4", /^or$/)).y - 4;
      if (t > am - 1.6 && t < S("he5") + 1) n.well([0, topY, 10, 15], topY - 92);
      if (t < T("he4", /daniel/) + 0.4) deepWord(["עָ", "מֹ", "ק"], "עָמֹק", am + 0.9, 620, 7.2, 25, { from: am - 0.3, until: T("he4", /daniel/) + 0.4, cols: [GO, CY] });
      if (t < S("he5") + 0.6) deepWord(["עַ", "מִּ", "י", "קָ", "תָ", "א"], "עַמִּיקָתָא", T("he4", /amiqata/) + 1.1, 650, 4.7, 22, { from: T("he4", /amiqata/) - 0.35, until: S("he5") + 0.6, cols: [GO, CY], gap: 0.1, spread: 0.3 });
      // the last word of Hebrew comes back
      const back = T("he5", /tehom/);
      if (t > back - 0.4 && t < S("gr1") + 1.2) deepWord(["תְּ", "ה", "וֹ", "ם"], "תְּהוֹם", back + 0.6, 1010, 4.2, 24, { from: back - 0.4, until: S("gr1") + 1.2, cols: [GO, [1, 0.95, 0.8]] });
      // the floor, and ABYSSOS coming apart
      const no = T("gr2", /^no$/), ab = T("gr1", /abyssos/), a1 = T("gr1", /^a$/), by = T("gr1", /byssos/, 1);
      if (t > S("gr1") - 0.4 && t < no + 4) n.floor(FLOOR_Y, no, 6);
      if (t > ab - 0.3 && t < no + 2.6) {
        const tm = by + 0.2, d = 27, h = 4.4, sp = easeOut((t - a1) / 0.6), A = gk("ἄ", "ἄβυσσος"), Y = gk("βυσσος", "ἄβυσσος"), per = 540 / wide(tm, 540, d), wa = A.ink * h * per, wy = Y.ink * h * per, tot = wa + wy + 14, ap = easeOut((t - ab + 0.3) / 0.8);
        const go = easeIn((t - no - 0.15) / 1.5) * 34;
        const put = (gl: Tex, cx: number, o: object, dy = 0) => { const q = ride(spot(tm, cx, 760, d + (1 - ap) * 40), tm, 0.85 * (1 - smooth(t, tm, tm + 1))); n.letter(gl, [q[0], q[1] - dy, q[2]], h * (1 + ((1 - ap) * 40) / d), { depth: 1.2, n: 12, amt: 0.3 + ap * 0.8, ...o }); };
        put(A, 572 - tot / 2 + wa / 2 - sp * 38, { cA: [1, 0.85, 0.5], cB: [1, 0.4, 0.2], cE: GO, amt: 0.3 + ap * 0.8 + sp * 0.35 }); put(Y, 572 + tot / 2 - wy / 2 + sp * 18, { cA: [1, 0.62, 0.9], cB: [0.45, 0.1, 0.8], cE: MG, rz: -go * 0.9, rx: -go }, go);
      }
      // bathos, over a net you can fill
      const ba = T("gr3", /bathos/);
      const bo = easeIn((t - T("gr3", /^on$/) + 0.5) / 0.7);
      if (t > ba - 0.4 && bo < 1) { const ap = easeOut((t - ba + 0.4) / 0.8) * (1 - bo); n.letter(gk("βάθος"), ride(spot(ba + 1.2, 540, 500, 27 + (1 - ap) * 40), ba + 1.2, 0.8), 5.4 * (1 + ((1 - ap) * 40) / 27), { cA: [0.6, 1, 0.95], cB: [0.1, 0.3, 0.95], cE: CY, amt: 0.3 + ap * 0.8 }); }
      const ab3 = T("gr3", /abyssos/);
      if (t > ab3 - 0.35 && t < S("gr4") + 0.9) { const ap = easeOut((t - ab3 + 0.35) / 0.5), fl = Math.sin(t * 31) > -0.6 ? 1 : 0.6; n.letter(gk("ἄβυσσος"), spot(ab3 + 0.5, 540, 760, 30), 4.6, { cA: [1, 0.45, 0.5], cB: [0.5, 0.04, 0.2], cE: RED, amt: ap * fl }); }
      // the climb: three verbs on one line
      const verbs: [string, RegExp, number][] = [["ἀνάγω", /anago/, 6.0], ["ἀνήγαγές με", /psalm/, 3.7], ["Ἐπανάγαγε", /epanago/, 4.1]];
      verbs.forEach(([w, re, h], i) => { const a = T("gr6", re) - 0.3, z = i < 2 ? T("gr6", verbs[i + 1][1]) - (i ? 0.2 : 0.5) : T("gr6", /sends/); if (t < a || t > z + 0.35) return; const tm = a + 0.4, ap = easeOut((t - a) / 0.6), out = easeIn((t - z) / 0.5); const q = ride(spot(tm, 570, 700, 27 + (1 - ap) * 40), tm, 0.97); n.letter(gk(w), [q[0], q[1] - out * 75 + (1 - ap) * 6, q[2]], h * (1 + ((1 - ap) * 40) / 27), { cA: [1, 0.85, 0.5], cB: [1, 0.3, 0.4], cE: GO, amt: 0.3 + ap * 0.85, rx: cam(tm).pitch * 0.8 }); });
    }

    // ===== everything made of light
    n.lights(() => {
      const run = (l: { text: string; words: { w: string; s: number; e: number }[] }, px: number, hot: RegExp, keep = 0.0): Run[] => l.words.map((w) => ({ text: w.w, font: SERIF, px, color: hot.test(strip(w.w)) ? GOLD : PALE, on: Math.max(keep, sat((t - w.s + 0.08) / 0.22)) }));
      const sign = (slot: string, rows: Row[], pos: V3, w: number, amt: number, o: object = {}) => { if (amt > 0.01) n.text(setText(n, slot, 1000, rows), pos, w, amt, o); };
      const mono = (text: string, color = CYAN, px = 30): Row => ({ runs: words(text).map((x) => ({ text: x, font: MONO, px, color })) });
      if (above && t < S("intro") + 0.8) {
        const la = line(tl, "ask"), lv = line(tl, "verse");
        sign("ask", [{ ...mono(`${tl.verse.ask!.ref} · ${tl.verse.translation}`.toUpperCase()), gap: 14 }, { runs: run(la, 60, /^deep$/) }], hold(spot(lerp(la.start, la.end, 0.7), 540, 640, 50), lerp(la.start, la.end, 0.7)), 27, win(la.start - 0.3, S("verse") - 0.1, 0.4, 0.6));
        sign("verse", [{ ...mono(`${tl.verse.ref} · ${tl.verse.translation}`.toUpperCase()), gap: 14 }, { runs: run(lv, 58, /^deep$/) }], hold(spot(lerp(lv.start, lv.end, 0.75), 540, 560, 50), lerp(lv.start, lv.end, 0.75)), 27, win(lv.start - 0.2, S("intro") + 0.5, 0.4, 0.6));
        n.glow([lx, 1.5, 128], 9, [0.5, 0.85, 1], (air.light?.[3] ?? 0) * 0.35);
      }
      const holo = (id: string, a: number, z: number, pos: V3, w: number, o: { ry?: number; rx?: number; amt?: number } = {}) => { const im = tex[`plate:${id}`]; if (!im || t < a || t > z) return; n.holo(im, pos, w, easeIO((t - a) / 1.3) * 1.2, (1 - easeIO((t - z + 0.6) / 0.6)) * (o.amt ?? 0.92), o); };
      if (above && t < plunge) {
        holo("boat", S("verse") + 0.3, S("intro") + 0.7, [0.4, 5.6, 74], 24, { amt: 1.5 });
        const d = T("en2", /deop/); sign("deop", [{ runs: [{ text: "dēop", font: ITALIC, px: 96, color: GOLD }] }, mono("OLD ENGLISH", PALE, 28)], [0, 10.6, 2], 22, win(d - 0.15, T("en2", /dive/) + 0.25));
        const wd = T("en2", /wide/), wh = T("en2", /width/); sign("wide", [{ runs: [{ text: "WIDE", font: DISPLAY, px: 76, color: PALE }, { text: "·", font: DISPLAY, px: 60, color: ROSE, on: sat((t - wh) / 0.2) }, { text: "WIDTH", font: DISPLAY, px: 76, color: GOLD, on: sat((t - wh) / 0.2) }] }], [0, 18, 0], 27, win(wd - 0.1, T("en2", /^deep$/, 1) + 0.2));
        const f = T("en3", /false/); sign("steep", [{ runs: [{ text: "FALSE FRIEND", font: DISPLAY, px: 58, color: "#ff8a9a" }], gap: 8 }, { runs: [{ text: "stēap", font: ITALIC, px: 74, color: PALE, on: sat((t - T("en3", /steap/)) / 0.2) }, { text: "=", font: SERIF, px: 60, color: PALE, on: sat((t - T("en3", /high/)) / 0.2) }, { text: "high", font: SERIF, px: 66, color: GOLD, on: sat((t - T("en3", /high/)) / 0.2) }] }], [-4.5, 20.2, -2], 24, win(f - 0.05, E("en3") + 0.35, 0.2, 0.3));
        // the line goes down; the count runs, then finds nothing
        const e4 = S("en4"), num = T("en4", /number/), k = easeOut((t - e4 - 0.2) / 1.2);
        if (t > e4) n.cord(-7.4, 8.1, 4.4, 4.4 - k * 9, [1, 0.8, 0.4]);
        const cnt = Math.round(Math.pow(Math.max(0, t - e4 - 0.3), 2.1) * 7); sign("count", [{ runs: [{ text: t < num ? `${cnt}` : "—", font: DISPLAY, px: 150, color: t < num ? CYAN : "#ff8a9a" }] }, mono(t < num ? "FATHOMS" : "NO NUMBER GIVEN", PALE, 32)], [0.6, 18.4, 2], 19, win(e4 + 0.3, b.dark + 0.7, 0.3, 0.6));
      }
      if (under) {
        // the sounding line, with a lamp lit for every picture: the timeline of the episode, hung upright
        const lx0 = -4.6, z0 = 8, end = -760, gold = t > T("he5", /bring/);
        n.cord(lx0, z0, 2, end, gold ? [1, 0.8, 0.4] : [0.75, 0.62, 0.42]);
        const v: number[] = []; const y0 = Math.floor(c.y / 5) * 5; for (let y = y0 - 45; y <= y0 + 45; y += 5) { if (y > 0) continue; const r = (y / 5) % 4 ? 0.42 : 0.8; v.push(lx0 - r, y, z0 + 0.02, lx0 + r, y, z0 + 0.02, lx0 - r, y - 0.09, z0 + 0.02, lx0 + r, y, z0 + 0.02, lx0 + r, y - 0.09, z0 + 0.02, lx0 - r, y - 0.09, z0 + 0.02); }
        n.tris(v, [0.9, 0.68, 0.32]);
        for (const [, a] of lamps(tl, b)) { const y = cam(a + 0.8).y - 3; if (Math.abs(y - c.y) < 60) { const on = easeOut((t - a) / 0.5); n.glow([lx0, y, z0 + 0.1], 0.7 + on * 1.7, on > 0 ? [1, 0.75, 0.35] : [0.3, 0.4, 0.6], 0.5 + on); } }
        // section signs on the trench wall
        const wall = (slot: string, s: string, tm: number) => sign(slot, [{ runs: [{ text: s, font: DISPLAY, px: 92, color: CYAN }] }], spot(tm, 790, 330, 30), 11, win(tm - 1.2, tm + 2.4, 0.5, 0.6), { ry: -24, gain: 1.7 });
        wall("wallH", "HEBREW", S("he1") + 1.0); wall("wallG", "GREEK", S("gr1") + 0.9);
        const tag = (slot: string, s: string, tm: number, sy: number, d: number, a: number, z: number, col = CYAN, w = 760) => sign(slot, [mono(s, col, 34)], ride(spot(tm, 540, sy, d), tm, 0), wide(tm, w, d), win(a, z, 0.35, 0.4), { gain: 1.4 });
        const te = T("he1", /tehom/); sign("t1", [mono("TEHOM · GENESIS 1:2", CYAN, 34)], ride(spot(te + 1.3, 540, 860, 24), te + 1.3, 0.55), wide(te, 760, 24), win(te + 0.4, T("he1", /came/), 0.35, 0.4), { gain: 1.4 });
        holo("fountains", T("he1", /flood/) - 0.1, T("he2", /that/), ride(spot(T("he1", /flood/) + 1.7, 540, 780, 32), T("he1", /flood/) + 1.7, 0.4), wide(E("he1"), 1080, 32), { rx: -7 });
        // Tiamat's footnote, and the stroke that kills her
        const ti = T("he2", /tiamat/), kill = T("he2", /kills/); sign("fn2", [mono(footnote(tl, "he2"), "#efe4ff", 34)], ride(spot(ti + 2.6, 540, 1130, 15), ti + 2.6, 0.94), wide(ti, 760, 15), win(ti + 1.7, E("he2") + 0.2));
        const ks = t - kill; if (ks > -0.05 && ks < 0.6) { const q0 = spot(kill, 980, 420, 24), q1 = spot(kill, 100, 1180, 24), k = easeOut(ks / 0.18), e: V3 = [lerp(q0[0], q1[0], k), lerp(q0[1], q1[1], k), q0[2]], a = 1 - sat(ks / 0.6); n.tris([q0[0], q0[1], q0[2], q0[0] + 0.25, q0[1] + 0.25, q0[2], ...e, q0[0], q0[1], q0[2], ...e, e[0] - 0.12, e[1] - 0.12, e[2]], [4 * a, 3.4 * a, 2.6 * a]); }
        const hv = T("he3", /hovers/); tag("t3", "MERACHEFET · HOVERING", E("he3"), 800, 26, hv + 0.3, T("he4", /second/), GOLD);
        const sp = T("he3", /speaks/), sq = spot(sp + 0.3, 540, 420, 40); n.glow([sq[0], sq[1] + 6, sq[2]], 26 * easeOut((t - sp + 0.1) / 0.8), [1, 0.92, 0.75], win(sp - 0.1, sp + 2, 0.2, 1.6) * 0.4);
        const am = T("he4", /amoq/); tag("t4", "AMOQ · DEEP, OF A WELL OR A THOUGHT", am + 0.9, 850, 24, am + 0.3, T("he4", /daniel/) - 0.2, CYAN, 900);
        holo("well", T("he4", /well/) - 0.2, T("he4", /amiqata/) + 0.1, ride(spot(T("he4", /thought/) + 0.4, 540, 850, 24), T("he4", /thought/) + 0.4, 0.62), wide(am, 860, 24), { rx: -12 });
        const aq = T("he4", /amiqata/); tag("t5", "ARAMAIC · DANIEL 2:22", aq + 1.1, 850, 21, aq + 0.2, S("he5") + 0.2, GOLD);
        // the psalm, and the gold thread that will be the way up
        holo("oldman", S("he5") + 0.2, T("he5", /^there$/) + 0.6, spot(T("he5", /^you$/), 550, 930, 27), wide(S("he5"), 830, 27));
        const fr = T("he5", /^you$/), ps = tl.design.psalm, heard = [/^depths$/, /^earth$/, /^again$/, /^bring$/].map((re) => T("he5", re)); // each Hebrew word lights as its English is spoken
        sign("psalm", [{ ...mono(ps.ref, CYAN, 30), gap: 6 }, { runs: words(ps.he).map((w: string, i: number) => ({ text: w, font: HEB, px: 74, rtl: true, color: w === ps.key ? GOLD : PALE, on: lerp(0.3, 1, sat((t - heard[i] + 0.1) / 0.3)) })) }], spot(T("he5", /^from$/), 540, 415, 26), wide(fr, 960, 26), win(fr - 0.2, S("gr1") + 0.4), { gain: 1.4 });
        // Greek
        const a1 = T("gr1", /^a$/), by = T("gr1", /byssos/, 1); sign("ab", [{ runs: [{ text: "A · WITHOUT", font: MONO, px: 36, color: GOLD, on: sat((t - a1) / 0.2) }, { text: "   ", font: MONO, px: 36, color: PALE }, { text: "BYSSOS · BOTTOM", font: MONO, px: 36, color: ROSE, on: sat((t - by) / 0.2) }] }], ride(spot(by + 0.2, 560, 960, 26), by + 0.2, 0.85 * (1 - smooth(t, by + 0.2, by + 1.2))), wide(by, 900, 26), win(a1 - 0.1, T("gr2", /^no$/) + 0.3), { gain: 1.4 });
        const ne = T("gr3", /nets/), nq = ride(spot(ne + 0.3, 540, 830, 29), ne + 0.3, 0.6); if (t > T("gr3", /bathos/) - 0.2 && t < T("gr3", /demons/) + 0.2) n.net([nq[0], nq[1] + easeIO((t - ne) / 1.6) * 3 - 1, nq[2]], easeIO((t - ne) / 1.6), win(T("gr3", /bathos/), T("gr3", /demons/), 0.8, 0.5) * 1.1);
        const ba = T("gr3", /bathos/); sign("t6", [mono("BATHOS · LUKE 5:4", CYAN, 34)], ride(spot(ba + 1.2, 540, 660, 26), ba + 1.2, 0.8), wide(ba, 760, 26), win(ba + 0.3, T("gr3", /^on$/) + 0.4, 0.35, 0.4), { gain: 1.4 });
        holo("lake", T("gr3", /same/), S("gr4") + 0.3, ride(spot(T("gr3", /beg/), 540, 760, 30), T("gr3", /beg/), 0.4), wide(ba, 900, 30));
        // who shall descend
        const r = tl.design.romans, p4 = T("gr4", /^who$/), to = T("gr4", /^that$/), q4 = spot(T("gr4", /abyssos/) + 0.6, 540, 700, 26);
        sign("rom", [{ ...mono(r.ref, CYAN, 30), gap: 10 }, { runs: words(r.greek).map((w: string, i: number) => ({ text: w, font: SERIF, px: 76, color: w === r.greek_key ? GOLD : PALE, on: sat((t - p4 + 0.1 - i * 0.26) / 0.25) })), gap: 26 },
          { runs: words(r.english).map((w: string, i: number) => ({ text: w, font: ITALIC, px: 54, color: /^deep/.test(w) || (w === "the") ? GOLD : PALE, on: sat((t - p4 - 0.9 - i * 0.12) / 0.25) })) }, { runs: words(r.english2).map((w: string, i: number) => ({ text: w, font: ITALIC, px: 54, color: /^up$/.test(w) ? GOLD : PALE, on: sat((t - to - i * 0.16) / 0.25) })), gap: 18 }, mono(r.credit, "#b9a6d8", 24)], q4, wide(p4, 960, 26), win(p4 - 0.3, S("gr5") + 0.3), { gain: 1.45 });
        // light where there should be nothing, then it rises past us
        const go = T("gr5", /brought/), up = easeIO((t - go + 0.1) / 1.5), g0 = spot(T("gr5", /floor/), 540, 1560, 70), gy = lerp(g0[1], cam(go).y + 60, up);
        holo("tomb", T("gr5", /^down$/) - 0.2, T("gr5", /brought/) + 0.4, spot(T("gr5", /floor/) + 0.2, 540, 790, 27), wide(go, 1040, 27));
        const lit = smooth(t, S("gr5"), T("gr5", /floor/)); n.glow([0, gy, lerp(g0[2], -6, up)], lerp(26, 34, up), [1, 0.82, 0.48], lit * (1 - smooth(t, E("gr5") + 0.3, S("gr6") + 0.8)) * lerp(1.1, 1.7, up));
        // the climb
        const v1 = T("gr6", /anago/), v2 = T("gr6", /psalm/), v3 = T("gr6", /epanago/), rt = (slot: string, s: string, a: number, z: number) => { const tm = a + 0.4; sign(slot, [mono(s, PALE, 34)], ride(spot(tm, 540, 890, 25), tm, 0.97), wide(tm, 880, 25), win(a + 0.1, z, 0.3, 0.3), { gain: 1.4, rx: cam(tm).pitch * 0.8 }); };
        rt("v1", "ANAGO · TO BRING UP · ROMANS 10:7", v1 - 0.3, v2 - 0.5); rt("v2", "YOU BROUGHT ME UP · PSALM 71:20, SEPTUAGINT", v2 - 0.3, v3 - 0.4); rt("v3", "PUT OUT · LUKE 5:4", v3 - 0.3, T("gr6", /sends/));
        const fz = v3 + 0.4; sign("fn6", [mono(footnote(tl, "gr6"), "#d9c9ff", 26)], ride(spot(fz, 540, 330, 25), fz, 0.97), wide(fz, 900, 25), win(v3, T("gr6", /sends/), 0.4, 0.3), { rx: cam(fz).pitch * 0.8 });
      }
      if (above && t > breach) {
        holo("feet", S("ev1") - 0.2, S("ev2") + 0.3, [0.2, 7.2, 14], wide(S("ev1"), 1000, 31));
        sign("anago", [mono("ANAGO · TO BRING UP, TO PUT OUT TO SEA", "#fff0c8", 34)], [0, 21.4, -4], 25, win(S("ev2") + 1.0, S("gm1") - 1.4, 0.4, 0.4), { gain: 1.4 });
      }
    });
  };

  // the Tower stands in the sea; its bottom three cards light, two come to hand, one sinks to Sheol
  const tower = (n: Neon, tex: Record<string, Tex>) => {
    const Z = -112, rise = easeOut((t - S("gm1") + 0.5) / 1.6), look = T("gm1", /bottom/), keep = T("gm1", /keep/), rest = T("gm1", /^rest$/), fin = S("gm2") - 0.35, N = 12, H = 8.6;
    const show = easeOut((t - S("gm1") - 0.1) / 1.0) * (1 - easeIO((t - look + 0.7) / 0.7)), fly = easeIO((t - fin) / 1.0);
    for (let i = N - 1; i >= 0; i--) {
      const lit = i < 3 ? smooth(t, look + i * 0.16, look + i * 0.16 + 0.3) : 0; let pos: V3 = [0, 3.4 + i * 2.7 - (1 - rise) * 44, Z], ry = i * 33 + t * 11, h = H, rz = 0, amt = 0.8 + 0.3 * lit;
      if (i < 3) { const k = easeIO((t - keep - i * 0.14) / 0.9), hand: V3 = [(i - 1) * 6.6, 9.4 + 0.3 * Math.sin(t * 1.7 + i), Z + 22]; pos = [lerp(pos[0], hand[0], k), lerp(pos[1], hand[1], k), lerp(pos[2], hand[2], k)]; ry = lerp(((ry + 180) % 360) - 180, (i - 1) * -9, k); h = lerp(H, 8.4, k);
        if (i === 1) { const s = easeIn((t - rest) / 1.5); pos = [pos[0], pos[1] - s * 17, pos[2] - 1 - s * 26]; rz = s * 10; } else { pos = [pos[0] * (1 + fly * 0.12), pos[1] - fly * 2.2, pos[2] - fly * 3]; } }
      if (pos[1] < -6) continue; n.card(tex.back, pos, h, { ry, rz, amt, lit: Math.max(lit, 0.28), cE: lit > 0.3 ? GO : MG });
    }
    if (tex.face) {
      if (show > 0.01) n.card(tex.face, [0, lerp(21, 9.6, show), lerp(Z, Z + 25, show)], lerp(5, 15, show), { ry: (1 - show) * 170 + 3 * Math.sin(t), lit: 0.35, amt: 1.0 });
      if (fly > 0.001) n.card(tex.face, [0, lerp(21, 8.2, fly), lerp(Z, Z + 27, fly)], lerp(5, 10.9, fly), { ry: (1 - fly) * -170 + 3 * Math.sin(t * 0.9), lit: 0.4, cE: CY, amt: 1.0 });
    }
  };

  const images = useMemo(() => { const o: Record<string, string | { src: string; focus?: number[] }> = {}; for (const pl of tl.illustrations ?? []) o[`plate:${pl.id}`] = { src: staticFile(pl.src), focus: pl.focus }; if (tl.card.face_src) o.face = staticFile(tl.card.face_src); if (tl.card.back_src) o.back = staticFile(tl.card.back_src); return o; }, [tl]);
  const cues = useMemo(() => sfx(tl, b), [tl, b]);
  const tcam = camAt(titleKeys, t), ctx = { tl, t, p, g: {} };
  return (
    <AbsoluteFill style={{ background: "#070318", overflow: "hidden" }}>
      <NeonStage scene={{ air, draw }} images={images} fonts={FONTS} />
      {t > S("intro") - 0.2 && t < b.w1 + 0.3 && <Stage cam={tcam}><TitleCard {...ctx} /></Stage>}
      <NeonCaptions tl={tl} t={t} hot={/^(deep|tehom|tiamat|amoq|amiqata|abyssos|byssos|bathos|anago|epanago)$/} />
      <EndCard tl={tl} t={t} p={p} />
      <Sound tl={tl} cues={cues} under={[plunge, breach]} />
    </AbsoluteFill>
  );
};

const footnote = (tl: Timeline, id: string): string => (tl.design.footnotes ?? []).find((f: { line: string }) => f.line === id)?.text ?? "";
/** When each picture under water arrives: its lamp on the sounding line lights then. */
const lamps = (tl: Timeline, b: B): [string, number][] => (tl.illustrations ?? []).filter((x: Plate) => !["boat", "feet"].includes(x.id)).map((x) => [x.id, b.T(x.line, x.from ? new RegExp(`^${x.from}`) : undefined)]);
/** The shared title card reads its camera from the storyboard's shots, which name wisdom's lines; only the cold open and title are used here. */
const titleTimeline = (tl: Timeline): Timeline => {
  const have = new Set(tl.segments.flatMap((s) => s.lines).map((l) => l.id)), late = tl.segments[1].lines[0];
  const extra = ["en1", "en2", "en3", "en4", "en5", "he1", "he2", "he3", "he4", "gr1", "gr2", "gr2b", "gr3", "ev1", "ev2", "gm1", "gm2"].filter((id) => !have.has(id)).map((id) => ({ ...late, id }));
  return { ...tl, segments: [...tl.segments, { id: "none", label: "", start: 0, end: 0, lines: extra }] };
};
const FONTS: [string, string][] = [['600 64px "Noto Serif"', "ἄβυσσος ἀνάγω Ἐπανάγαγε deep"], ['italic 400 64px "Noto Serif"', "dēop stēap Who"], ['600 64px "Noto Serif Hebrew"', "תְּהוֹם עָמֹק"], ['700 32px "Space Mono"', "ABC"], ['900 64px "Orbitron"', "DEEP"]];

function sfx(tl: Timeline, b: B): Cue[] {
  const { T, S } = b, c: Cue[] = [{ src: "sting.wav", at: 0, gain: 0.25 }];
  for (const id of ["ask", "verse"]) for (const w of line(tl, id).words) if (strip(w.w) === "deep") c.push({ src: "crush.wav", at: w.s, gain: 0.4 });
  c.push({ src: "whoosh.wav", at: b.w0 - 0.2, gain: 0.75 }, { src: "boom.wav", at: b.w1 - 0.05, gain: 0.55 });
  c.push({ src: "splash.wav", at: T("en2", /dive/) + 0.95, gain: 0.3 }, { src: "splash.wav", at: T("en2", /dip/) + 0.95, gain: 0.25 }, { src: "pop.wav", at: T("en2", /^th$/), gain: 0.3 }, { src: "boom.wav", at: T("en2", /^deep$/, 1) + 0.95, gain: 0.3 });
  c.push({ src: "crush.wav", at: T("en3", /false/), gain: 0.35 }, { src: "splash.wav", at: b.plunge - 0.05, gain: 0.6 }, { src: "boom.wav", at: b.plunge, gain: 0.6 });
  for (const [id, re] of [["he1", /tehom/], ["he4", /amoq/], ["he4", /amiqata/], ["gr1", /abyssos/], ["gr3", /bathos/]] as const) c.push({ src: "boom.wav", at: T(id, re) - 0.1, gain: 0.35 });
  c.push({ src: "whoosh.wav", at: T("he1", /flood/) - 0.5, gain: 0.35 }, { src: "whoosh.wav", at: S("he2") - 0.3, gain: 0.35 }, { src: "crush.wav", at: T("he2", /kills/), gain: 0.45 }, { src: "off.wav", at: T("he3", /^no$/), gain: 0.5 });
  c.push({ src: "boom.wav", at: T("gr2", /^no$/), gain: 0.95 }, { src: "whoosh.wav", at: b.E("gr2"), gain: 0.4 }, { src: "whoosh.wav", at: T("gr5", /brought/) - 0.5, gain: 0.5 }, { src: "rise.wav", at: b.breach - 3.6, gain: 0.55 }, { src: "splash.wav", at: b.breach - 0.05, gain: 0.75 }, { src: "boom.wav", at: b.breach, gain: 0.7 });
  c.push({ src: "whoosh.wav", at: S("gm1") - 0.4, gain: 0.45 }, { src: "splash.wav", at: T("gm1", /^rest$/) + 1.0, gain: 0.3 }); for (let i = 0; i < 3; i++) c.push({ src: "pop.wav", at: T("gm1", /bottom/) + i * 0.16, gain: 0.28 });
  return c;
}

import { interpolate, Easing } from "remotion";
import type { Line, Segment, Timeline } from "./types";

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0→1→0 envelope for a window, with fade lengths in seconds. */
export function windowed(t: number, start: number, end: number, fadeIn = 0.35, fadeOut = 0.35) {
  if (t < start - 0.001 || t > end + fadeOut) return 0;
  const a = interpolate(t, [start, start + fadeIn], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const b = interpolate(t, [end, end + fadeOut], [1, 0], { ...clamp, easing: Easing.in(Easing.cubic) });
  return Math.min(a, b);
}

export const ease = (t: number, a: number, b: number) =>
  interpolate(t, [a, b], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });

export function segment(tl: Timeline, id: string): Segment {
  const s = tl.segments.find((x) => x.id === id);
  if (!s) throw new Error(`no segment ${id}`);
  return s;
}

export const lineById = (tl: Timeline, id: string): Line | undefined =>
  tl.segments.flatMap((s) => s.lines).find((l) => l.id === id);

export const linesByCue = (tl: Timeline, cue: string): Line[] =>
  tl.segments.flatMap((s) => s.lines).filter((l) => l.cue === cue);

/** Time the narrator says the first word matching `re` in a line (or the line start). */
export function wordAt(line: Line | undefined, re: RegExp, fallback = 0): number {
  if (!line) return fallback;
  const w = line.words.find((x) => re.test(x.w.toLowerCase()));
  return w ? w.s : line.start;
}

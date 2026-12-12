/**
 * Narration → timeline. Two ways in:
 *  fromTake: one recorded take of the whole script plus its word timings (the normal path).
 *  perLine:  one clip per line from a TTS backend or hand-made files, with gaps added between them.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type { Line, Segment, Word } from "../../src/types";
import { wordTimes } from "./align";
import { narrate } from "./voice";

type SpecLine = { id: string; cue: string; text: string; say?: string; chip?: string; quote?: Line["quote"]; false_friend?: Line["false_friend"]; seg: string };
type TakeWord = { text: string; start: number; end: number };

const tokens = (s: string) => s.replace(/\[[^\]]*\]/g, " ").split(/\s+/).filter(Boolean);
const isTag = (w: string) => /^\[|\]$/.test(w);
const norm = (w: string) => w.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "");
const AUDIO = ["mp3", "wav", "m4a", "flac"];

export function findTake(epDir: string) {
  const audio = AUDIO.map((e) => path.join(epDir, "narration", `take.${e}`)).find(fs.existsSync);
  const words = path.join(epDir, "narration", "take.words.json");
  return { audio, words: fs.existsSync(words) ? words : undefined };
}

/**
 * Pauses longer than maxGap are shortened to maxGap: returns the kept stretches of audio
 * and a function that moves a time in the take to the same moment in the tightened audio.
 */
function tighten(words: TakeWord[], maxGap: number, total: number) {
  const cuts: { a: number; b: number }[] = [];
  for (let i = 1; i < words.length; i++) {
    const gap = words[i].start - words[i - 1].end;
    if (gap > maxGap) {
      const mid = (words[i - 1].end + words[i].start) / 2, cut = gap - maxGap;
      cuts.push({ a: mid - cut / 2, b: mid + cut / 2 });
    }
  }
  const keep: { a: number; b: number }[] = [];
  let at = 0;
  for (const c of cuts) { keep.push({ a: at, b: c.a }); at = c.b; }
  keep.push({ a: at, b: total });
  const move = (t: number) => t - cuts.filter((c) => c.b <= t).reduce((s, c) => s + (c.b - c.a), 0);
  return { keep, move, saved: cuts.reduce((s, c) => s + (c.b - c.a), 0) };
}

export function fromTake(o: { lines: SpecLine[]; format: any; epDir: string; pub: string; lead: number; tail: number; maxGap?: number }) {
  const take = findTake(o.epDir);
  if (!take.words) throw new Error("voice.backend is take: run `npm run take -- <episode>` first (needs narration/take.words.json)");
  let heard: TakeWord[] = JSON.parse(fs.readFileSync(take.words, "utf8")).words.filter((w: TakeWord) => !isTag(w.text));
  let keep: { a: number; b: number }[] | null = null;
  if (o.maxGap && take.audio) {
    const total = parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", take.audio], { encoding: "utf8" }));
    const tt = tighten(heard, o.maxGap, total);
    heard = heard.map((w) => ({ ...w, start: tt.move(w.start), end: tt.move(w.end) }));
    keep = tt.keep;
    console.log(`take: pauses over ${o.maxGap}s shortened, ${tt.saved.toFixed(1)}s saved`);
  }
  let k = 0;
  const timed = new Map<string, Line>();
  for (const l of o.lines) {
    const said = tokens(l.say ?? l.text);
    const got = heard.slice(k, k + said.length);
    k += said.length;
    if (got.length < said.length) throw new Error(`take ends before line ${l.id}`);
    const off = said.filter((w, i) => !w.startsWith("/") && norm(w) !== norm(got[i].text)).length;
    if (off > 1) console.warn(`warning: line ${l.id} doesn't match the take's words (${off} differ); check the spec against the take`);
    const shown = l.text.split(/\s+/).filter(Boolean);
    let words: Word[];
    if (shown.length === got.length) words = shown.map((w, i) => ({ w, s: +(o.lead + got[i].start).toFixed(3), e: +(o.lead + got[i].end).toFixed(3) }));
    else {
      const s0 = got[0].start, e0 = got[got.length - 1].end;
      words = shown.map((w, i) => ({ w, s: +(o.lead + s0 + ((e0 - s0) * i) / shown.length).toFixed(3), e: +(o.lead + s0 + ((e0 - s0) * (i + 0.9)) / shown.length).toFixed(3) }));
    }
    timed.set(l.id, { id: l.id, text: l.text, cue: l.cue, chip: l.chip, quote: l.quote, false_friend: l.false_friend, start: words[0].s, end: words[words.length - 1].e, audio: "", words, timing: "aligned" });
  }
  if (k < heard.length) console.warn(`warning: the take has ${heard.length - k} more word(s) than the script`);

  const ordered = o.lines.map((l) => timed.get(l.id)!);
  const intro = ordered.find((l) => l.cue === "intro");
  let warp = { start: 0, end: 0 };
  if (intro) {
    const next = ordered[ordered.indexOf(intro) + 1];
    warp = { start: +(intro.end + 0.05).toFixed(3), end: +Math.min(next ? next.start - 0.1 : intro.end + 1.2, intro.end + 1.3).toFixed(3) };
  }
  const total = ordered[ordered.length - 1].end + o.tail;
  const segments: Segment[] = o.format.segments.map((s: any) => {
    const ls = o.lines.filter((l) => l.seg === s.id).map((l) => timed.get(l.id)!);
    return { id: s.id, label: s.label, start: 0, end: 0, lines: ls };
  });
  segments.forEach((s, i) => {
    s.start = i === 0 ? 0 : +Math.max(s.lines[0].start - 0.35, segments[i - 1].lines[segments[i - 1].lines.length - 1].end + 0.05).toFixed(3);
  });
  segments.forEach((s, i) => { s.end = i < segments.length - 1 ? segments[i + 1].start : +total.toFixed(3); });

  let narration: { src: string; at: number } | null = null;
  if (take.audio) {
    const dst = path.join(o.pub, "voice-take.wav");
    const norm = "loudnorm=I=-16:TP=-1.5:LRA=11";
    if (keep) {
      // cut the long pauses out; each kept stretch fades in and out over 10 ms so the joins don't click
      const parts = keep.map((k, i) => `[0:a]atrim=${k.a.toFixed(3)}:${k.b.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st=${Math.max(0, k.b - k.a - 0.01).toFixed(3)}:d=0.01[p${i}]`);
      parts.push(`${keep.map((_, i) => `[p${i}]`).join("")}concat=n=${keep.length}:v=0:a=1,${norm}[out]`);
      execFileSync("ffmpeg", ["-y", "-v", "error", "-i", take.audio, "-filter_complex", parts.join(";"), "-map", "[out]", "-ar", "44100", "-ac", "1", dst]);
    } else execFileSync("ffmpeg", ["-y", "-v", "error", "-i", take.audio, "-af", norm, "-ar", "44100", "-ac", "1", dst]);
    narration = { src: "voice-take.wav", at: o.lead };
  } else console.warn("warning: narration/take.words.json found but no take audio; rendering without the voice");
  return { segments, warp, total, narration };
}

export async function perLine(o: { lines: SpecLine[]; format: any; spec: any; backend: string; epDir: string; cache: string; pub: string }) {
  const voiced = await narrate({ lines: o.lines, backend: o.backend, spec: o.spec, epDir: o.epDir, cache: o.cache, pub: o.pub, root: path.resolve(o.epDir, "../..") });
  const t = o.format.timing;
  let clock = t.lead_in;
  let warp = { start: 0, end: 0 };
  const segments: Segment[] = [];
  for (const [si, seg] of o.format.segments.entries()) {
    if (si > 0) clock += t.gap_segment;
    const segStart = si === 0 ? 0 : clock;
    const out: Line[] = [];
    for (const [li, l] of o.spec.script[seg.id].entries() as IterableIterator<[number, SpecLine]>) {
      if (li > 0) clock += t.gap_line;
      const v = voiced[l.id];
      const rel = wordTimes(l.text, v, o.pub);
      const words: Word[] = rel.words.map((w) => ({ w: w.w, s: +(clock + w.s).toFixed(3), e: +(clock + w.e).toFixed(3) }));
      out.push({ id: l.id, text: l.text, cue: l.cue, chip: l.chip, quote: l.quote, false_friend: l.false_friend, start: +clock.toFixed(3), end: +(clock + v.duration).toFixed(3), audio: v.file, words, timing: rel.timing });
      clock += v.duration;
      if (l.cue === "intro") { warp = { start: clock, end: clock + t.warp }; clock += t.warp; }
    }
    segments.push({ id: seg.id, label: seg.label, start: +segStart.toFixed(3), end: +clock.toFixed(3), lines: out });
    const len = clock - segStart, [a, b] = seg.target;
    if (len > (b - a) * 1.4 + 1) console.warn(`warning: segment "${seg.id}" runs ${len.toFixed(1)}s, planned ${b - a}s`);
  }
  const total = clock + t.tail;
  segments[segments.length - 1].end = +total.toFixed(3);
  return { segments, warp, total, narration: null as { src: string; at: number } | null };
}

/**
 * Narration → timeline. Two ways in:
 *  fromTake: one recorded take of the whole script plus its word timings (the normal path).
 *  perLine:  one clip per line from a TTS backend or hand-made files, with gaps added between them.
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type { Line, Segment, Word } from "../../src/types";
import { wordTimes } from "./align";
import { narrate } from "./voice";

type SpecLine = { id: string; cue: string; text: string; say?: string; hold_before?: number; hold_after?: number; chip?: string; caption_break?: string; quote?: Line["quote"]; false_friend?: Line["false_friend"]; seg: string };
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
 * Pauses are edited to fit: any pause longer than maxGap is shortened to maxGap, and at a line
 * boundary the spec can ask for more room (`hold_before` on a line, `hold_after` on the line
 * before it), which is added as silence. Returns the pieces of audio to keep (or silence to add)
 * and a function that moves a time in the take to the same moment in the edited audio.
 */
type Piece = { a: number; b: number } | { silence: number };
// The aligner's word times can stretch a word over the pause after it (a TTS take often ends a
// sentence, then pauses, with the last word's end marked at the next word's start). Cutting or
// holding at those times lands inside a word and leaves a stray syllable. So read the take's real
// silences and move each word boundary onto the longest silence that lies between the two words.
function snapToSilence(words: TakeWord[], audio: string) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", audio, "-af", "silencedetect=n=-40dB:d=0.12", "-f", "null", "-"], { encoding: "utf8" });
  const quiet: [number, number][] = [];
  let open: number | null = null;
  for (const m of (r.stderr ?? "").matchAll(/silence_(start|end): ([0-9.]+)/g)) {
    if (m[1] === "start") open = +m[2];
    else if (open !== null) { quiet.push([open, +m[2]]); open = null; }
  }
  let moved = 0;
  for (let i = 1; i < words.length; i++) {
    const a = words[i - 1], b = words[i];
    const lo = a.start, hi = b.end - 0.05;
    const fits = quiet.filter(([s, e]) => s >= lo && e <= hi && e >= a.end - 1.5 && s <= b.start + 0.3);
    if (!fits.length) continue;
    const [s, e] = fits.reduce((x, y) => (y[1] - y[0] > x[1] - x[0] ? y : x));
    const end = Math.max(a.start + 0.05, s + 0.03), start = Math.max(end, e - 0.02);
    if (Math.abs(end - a.end) > 0.05 || Math.abs(start - b.start) > 0.05) moved++;
    a.end = end; b.start = start;
  }
  return moved;
}

function editPauses(words: TakeWord[], maxGap: number, total: number, extra: Map<number, number>) {
  const ops: { a: number; b: number; add: number }[] = []; // cut [a,b], then add `add` seconds of silence at b
  for (let i = 1; i < words.length; i++) {
    const gap = words[i].start - words[i - 1].end;
    const want = maxGap + (extra.get(i) ?? 0);
    const mid = (words[i - 1].end + words[i].start) / 2;
    if (gap > want) ops.push({ a: mid - (gap - want) / 2, b: mid + (gap - want) / 2, add: 0 });
    else if (extra.get(i) && gap < want) ops.push({ a: mid, b: mid, add: want - Math.max(gap, 0) });
  }
  const pieces: Piece[] = [];
  let at = 0;
  for (const o of ops) {
    if (o.a > at) pieces.push({ a: at, b: o.a });
    if (o.add > 0) pieces.push({ silence: o.add });
    at = o.b;
  }
  pieces.push({ a: at, b: total });
  const move = (t: number) => t + ops.filter((o) => o.b <= t).reduce((s, o) => s - (o.b - o.a) + o.add, 0);
  return { pieces, move, saved: ops.reduce((s, o) => s + (o.b - o.a), 0), added: ops.reduce((s, o) => s + o.add, 0) };
}

/** Words timed at the narrator's measured pace (0.0587 s a letter over two episodes), with the spec's holds: a stand-in until the take is recorded. */
export function placeholderWords(lines: SpecLine[], format: any): TakeWord[] {
  const out: TakeWord[] = []; let at = 0;
  lines.forEach((l, i) => {
    const prev = i ? lines[i - 1] : null;
    if (prev) at += 0.7 + (l.hold_before ?? 0) + (prev.hold_after ?? 0) + (prev.cue === "intro" ? (format.timing?.title_hold ?? 0) + 0.4 : 0);
    tokens(l.text).forEach((w, k, all) => {
      const d = 0.0587 * Math.max(2.4, norm(w).length + 0.9);
      out.push({ text: tokens(l.say ?? l.text)[k] ?? w, start: at, end: at + d }); at += d + 0.012 + (k === all.length - 1 ? 0 : /[.?!]”?$/.test(w) ? 0.55 : /[,:;]$/.test(w) ? 0.24 : 0);
    });
  });
  return out;
}

export function fromTake(o: { lines: SpecLine[]; format: any; epDir: string; pub: string; lead: number; tail: number; maxGap?: number; words?: TakeWord[] }) {
  const take = o.words ? { audio: undefined, words: "placeholder" } : findTake(o.epDir);
  if (!take.words) throw new Error("voice.backend is take: run `npm run take -- <episode>` first (needs narration/take.words.json)");
  let heard: TakeWord[] = o.words ?? JSON.parse(fs.readFileSync(take.words, "utf8")).words.filter((w: TakeWord) => !isTag(w.text));
  // where each line starts in the take's words, so the spec's holds land on the right pause
  const extra = new Map<number, number>();
  // the title card: after the intro line, hold on the HYPERTEXT wordmark before the warp (formats/*.yaml timing.title_hold)
  const titleHold = o.format.timing?.title_hold ?? 0;
  {
    let n = 0;
    o.lines.forEach((l, li) => {
      const prev = li > 0 ? o.lines[li - 1] : null;
      const before = (l.hold_before ?? 0) + (prev?.hold_after ?? 0) + (prev?.cue === "intro" ? titleHold : 0);
      if (n > 0 && before > 0) extra.set(n, before);
      n += tokens(l.say ?? l.text).length;
    });
  }
  let keep: Piece[] | null = null;
  if ((o.maxGap || extra.size) && take.audio) {
    const total = parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", take.audio], { encoding: "utf8" }));
    const moved = snapToSilence(heard, take.audio);
    if (moved) console.log(`take: ${moved} word boundaries moved onto the take's real pauses`);
    const tt = editPauses(heard, o.maxGap ?? 99, total, extra);
    heard = heard.map((w) => ({ ...w, start: tt.move(w.start), end: tt.move(w.end) }));
    keep = tt.pieces;
    console.log(`take: pauses over ${o.maxGap}s shortened (${tt.saved.toFixed(1)}s saved), ${tt.added.toFixed(1)}s of held pauses added`);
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
    timed.set(l.id, { id: l.id, text: l.text, cue: l.cue, chip: l.chip, caption_break: l.caption_break, quote: l.quote, false_friend: l.false_friend, start: words[0].s, end: words[words.length - 1].e, audio: "", words, timing: "aligned" });
  }
  if (k < heard.length) console.warn(`warning: the take has ${heard.length - k} more word(s) than the script`);

  const ordered = o.lines.map((l) => timed.get(l.id)!);
  const intro = ordered.find((l) => l.cue === "intro");
  let warp = { start: 0, end: 0 };
  if (intro) {
    const next = ordered[ordered.indexOf(intro) + 1];
    // the warp ends just before the next line; it lasts timing.warp, and the title card holds in the time before it
    const wEnd = next ? next.start - 0.1 : intro.end + titleHold + 1.2;
    const wLen = o.format.timing?.warp ?? 1.0;
    warp = { start: +Math.max(intro.end + 0.05, wEnd - wLen).toFixed(3), end: +wEnd.toFixed(3) };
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
      const fmt = "aresample=44100,aformat=sample_fmts=fltp:channel_layouts=mono";
      const parts = keep.map((k, i) => "silence" in k
        ? `aevalsrc=0:c=mono:s=44100:d=${k.silence.toFixed(3)},${fmt}[p${i}]`
        : `[0:a]atrim=${k.a.toFixed(3)}:${k.b.toFixed(3)},asetpts=PTS-STARTPTS,${fmt},afade=t=in:d=0.01,afade=t=out:st=${Math.max(0, k.b - k.a - 0.01).toFixed(3)}:d=0.01[p${i}]`);
      parts.push(`${keep.map((_, i) => `[p${i}]`).join("")}concat=n=${keep.length}:v=0:a=1,${norm}[out]`);
      execFileSync("ffmpeg", ["-y", "-v", "error", "-i", take.audio, "-filter_complex", parts.join(";"), "-map", "[out]", "-ar", "44100", "-ac", "1", dst]);
    } else execFileSync("ffmpeg", ["-y", "-v", "error", "-i", take.audio, "-af", norm, "-ar", "44100", "-ac", "1", dst]);
    narration = { src: "voice-take.wav", at: o.lead };
  } else if (!o.words) console.warn("warning: narration/take.words.json found but no take audio; rendering without the voice");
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
      if (l.cue === "intro") { clock += t.title_hold ?? 0; warp = { start: clock, end: clock + t.warp }; clock += t.warp; }
    }
    segments.push({ id: seg.id, label: seg.label, start: +segStart.toFixed(3), end: +clock.toFixed(3), lines: out });
    const len = clock - segStart, [a, b] = seg.target;
    if (len > (b - a) * 1.4 + 1) console.warn(`warning: segment "${seg.id}" runs ${len.toFixed(1)}s, planned ${b - a}s`);
  }
  const total = clock + t.tail;
  segments[segments.length - 1].end = +total.toFixed(3);
  return { segments, warp, total, narration: null as { src: string; at: number } | null };
}

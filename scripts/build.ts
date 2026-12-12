/**
 * One command from spec to video.
 *   npm run build -- 001-wisdom            voice, timing, audio, contact sheet, render
 *   npm run build -- 001-wisdom --stills   stop after the contact sheet
 *   npm run build -- 001-wisdom --voice coqui   override the spec's narration backend
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import type { Card, Line, Segment, Timeline, Word } from "../src/types";
import { renderShort, renderContactSheet } from "./lib/render";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

function loadEnv() {
  const f = path.join(ROOT, ".env");
  if (!fs.existsSync(f)) return;
  for (const raw of fs.readFileSync(f, "utf8").split("\n")) {
    const m = raw.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && m[2] !== "" && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
  }
}

function sh(cmd: string, args: string[], opts: { quiet?: boolean } = {}) {
  return execFileSync(cmd, args, { stdio: opts.quiet ? ["ignore", "pipe", "pipe"] : ["ignore", "pipe", "inherit"], encoding: "utf8" });
}

function duration(file: string): number {
  return parseFloat(sh("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { quiet: true }));
}

const hash = (s: string) => createHash("sha1").update(s).digest("hex").slice(0, 10);

type SpecLine = { id: string; cue: string; text: string; say?: string; chip?: string };

async function main() {
  loadEnv();
  const args = process.argv.slice(2);
  const epId = args.find((a) => !a.startsWith("--"));
  if (!epId) throw new Error("usage: npm run build -- <episode-id> [--stills] [--voice <backend>]");
  const flag = (n: string) => args.includes(`--${n}`);
  const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };

  const epDir = path.join(ROOT, "episodes", epId);
  const spec = YAML.parse(fs.readFileSync(path.join(epDir, "spec.yaml"), "utf8"));
  const format = YAML.parse(fs.readFileSync(path.join(ROOT, "formats", `${spec.format}.yaml`), "utf8"));
  const build = path.join(epDir, ".build");
  const pub = path.join(build, "public");
  const cache = path.join(build, "voice-cache");
  fs.mkdirSync(pub, { recursive: true });
  fs.mkdirSync(cache, { recursive: true });

  // ---- schema check: every segment of the format needs at least one line
  for (const seg of format.segments) {
    if (!spec.script?.[seg.id]?.length) throw new Error(`spec is missing script for segment "${seg.id}"`);
    for (const l of spec.script[seg.id]) if (!l.id || !l.text || !l.cue) throw new Error(`line in "${seg.id}" needs id, text and cue`);
  }

  // ---- card: fill missing fields from the Hypertext repo when it is checked out
  const card: Card = { ...spec.card };
  const repo = process.env.HYPERTEXT_REPO ? path.resolve(ROOT, process.env.HYPERTEXT_REPO) : null;
  if (repo && spec.card?.path && fs.existsSync(path.join(repo, spec.card.path))) {
    const c = JSON.parse(fs.readFileSync(path.join(repo, spec.card.path), "utf8")).content;
    const fill: Partial<Card> = {
      number: c.NUMBER, word: c.WORD, gloss: c.GLOSS, card_type: c.CARD_TYPE, rarity: c.RARITY_TEXT,
      stats: { lore: c.STAT_LORE, context: c.STAT_CONTEXT, complexity: c.STAT_COMPLEXITY }, ability: c.ABILITY_TEXT,
      hebrew: c.HEBREW, hebrew_translit: c.HEBREW_TRANSLIT, greek: c.GREEK, greek_translit: c.GREEK_TRANSLIT,
      ot_refs: c.OT_REFS, nt_refs: c.NT_REFS,
    };
    for (const [k, v] of Object.entries(fill)) if ((card as any)[k] == null && v != null) (card as any)[k] = v;
    console.log(`card: filled from ${spec.card.path}`);
  }

  // ---- narration
  const backend: string = opt("voice") ?? spec.voice?.backend ?? "pocket";
  const lines: (SpecLine & { seg: string })[] = format.segments.flatMap((s: any) => spec.script[s.id].map((l: SpecLine) => ({ ...l, seg: s.id })));
  const { narrate } = await import("./lib/voice");
  const voiced = await narrate({ lines, backend, spec, epDir, cache, pub, root: ROOT });

  // ---- word timing
  const { wordTimes } = await import("./lib/align");

  // ---- timeline
  const t = format.timing;
  let clock = t.lead_in;
  let warp = { start: 0, end: 0 };
  const segments: Segment[] = [];
  for (const [si, seg] of format.segments.entries()) {
    if (si > 0) clock += t.gap_segment;
    const segStart = si === 0 ? 0 : clock;
    const out: Line[] = [];
    for (const [li, l] of spec.script[seg.id].entries() as IterableIterator<[number, SpecLine]>) {
      if (li > 0) clock += t.gap_line;
      const v = voiced[l.id];
      const rel = wordTimes(l.text, v, pub);
      const words: Word[] = rel.words.map((w) => ({ w: w.w, s: +(clock + w.s).toFixed(3), e: +(clock + w.e).toFixed(3) }));
      out.push({ id: l.id, text: l.text, cue: l.cue, chip: l.chip, start: +clock.toFixed(3), end: +(clock + v.duration).toFixed(3), audio: v.file, words, timing: rel.timing });
      clock += v.duration;
      if (l.cue === "intro") { warp = { start: clock, end: clock + t.warp }; clock += t.warp; }
    }
    segments.push({ id: seg.id, label: seg.label, start: +segStart.toFixed(3), end: +clock.toFixed(3), lines: out });
    const len = clock - segStart, [a, b] = seg.target;
    if (len > (b - a) * 1.4 + 1) console.warn(`warning: segment "${seg.id}" runs ${len.toFixed(1)}s, planned ${b - a}s`);
  }
  const total = clock + t.tail;
  segments[segments.length - 1].end = +total.toFixed(3);

  // ---- sound: effects, music
  sh("python3", [path.join(ROOT, "tools/sfx.py"), pub, String(Math.ceil(total + 2))]);
  const sfx: Timeline["sfx"] = [];
  const hook = segments[0].lines.find((l) => l.cue === "verse");
  if (hook) {
    sfx.push({ src: "sting.wav", at: 0, gain: 0.35 });
    const hl = (spec.verse.highlight as string).toLowerCase();
    for (const w of hook.words) {
      const clean = w.w.toLowerCase().replace(/[^a-z]/g, "");
      if (clean === hl) sfx.push({ src: "crush.wav", at: w.s, gain: 0.6 });
      else if (["fear", "lord", "beginning"].includes(clean)) sfx.push({ src: "pop.wav", at: w.s, gain: 0.35 });
    }
  }
  sfx.push({ src: "whoosh.wav", at: Math.max(0, warp.start - 0.15), gain: 0.7 });
  for (const s of segments.slice(1)) sfx.push({ src: "pop.wav", at: s.start, gain: 0.25 });
  let music: Timeline["music"] = null;
  if (spec.music?.file) {
    const src = path.resolve(epDir, spec.music.file);
    const ext = path.extname(src);
    fs.copyFileSync(src, path.join(pub, `music${ext}`));
    music = { src: `music${ext}`, gain: Math.pow(10, (spec.music.gain_db ?? -18) / 20) };
  } else {
    music = { src: "pad.wav", gain: Math.pow(10, ((spec.music?.gain_db ?? -20) - 4) / 20) };
  }

  const timeline: Timeline = {
    id: spec.id, title: spec.title, fps: format.fps, width: format.width, height: format.height,
    duration: +total.toFixed(3), durationInFrames: Math.ceil(total * format.fps), segments, warp, sfx, music,
    card, verse: spec.verse, look: spec.look, game: spec.game,
  };
  fs.writeFileSync(path.join(build, "timeline.json"), JSON.stringify(timeline, null, 2));
  fs.writeFileSync(path.join(pub, "timeline.json"), JSON.stringify(timeline));
  console.log(`timeline: ${total.toFixed(1)}s, ${segments.map((s) => `${s.id} ${(s.end - s.start).toFixed(1)}s`).join(", ")}`);

  const outDir = path.join(ROOT, "out");
  fs.mkdirSync(outDir, { recursive: true });
  const sheet = await renderContactSheet(ROOT, pub, timeline, path.join(outDir, `${epId}-contact.jpg`));
  console.log(`contact sheet: ${sheet}`);
  if (flag("stills")) return;
  const mp4 = await renderShort(ROOT, pub, timeline, path.join(outDir, `${epId}.mp4`));
  console.log(`video: ${mp4}`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });

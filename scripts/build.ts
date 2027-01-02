/**
 * One command from spec to video.
 *   npm run build -- 001-wisdom            voice, timing, audio, contact sheet, render
 *   npm run build -- 001-wisdom --stills   stop after the contact sheet
 *   npm run build -- 001-wisdom --voice coqui   override the spec's narration backend
 *   npm run build -- 001-wisdom --frames 3.2,10  render single frames (seconds) to out/<id>-frames/
 *   npm run build -- 001-wisdom --draft     fast half-size check render to out/<id>-draft.mp4
 *   npm run build -- 001-wisdom --range 70,95   render only those seconds (combine with --draft)
 *   npm run progress -- 001-wisdom          show how far a running render is
 * Progress is written to $HYPERTEXT_PROGRESS_DIR/<id>.progress.json, else /mnt/project-files/hypertext/renders
 * when that shared folder exists (Claude's cloud workspace), else out/<id>.progress.json.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import type { Card, Line, Segment, Timeline, Word } from "../src/types";
import { renderShort, renderContactSheet, renderStills } from "./lib/render";
import { writeGlyphs } from "./lib/glyphs";
import { fromTake, perLine, placeholderWords } from "./lib/timeline";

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

type SpecLine = { id: string; cue: string; text: string; say?: string; chip?: string; quote?: any; false_friend?: any };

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

  // ---- narration and timeline
  const backend: string = opt("voice") ?? spec.voice?.backend ?? "pocket";
  const lines: (SpecLine & { seg: string })[] = format.segments.flatMap((s: any) => spec.script[s.id].map((l: SpecLine) => ({ ...l, seg: s.id })));
  const t = format.timing;
  const { segments, warp, total, narration } = backend === "placeholder"
    // no voice yet: words timed at the narrator's usual pace, silent, so the picture can be built before the take
    ? fromTake({ lines, format, epDir, pub, lead: t.lead_in, tail: t.tail, words: placeholderWords(lines, format) })
    : backend === "take"
    ? fromTake({ lines, format, epDir, pub, lead: t.lead_in, tail: t.tail, maxGap: spec.voice?.take_max_gap })
    : await perLine({ lines, format, spec, backend, epDir, cache, pub });

  // ---- glyph outlines for the drawn Hebrew, Aramaic, root and Greek
  const d = spec.design ?? {};
  const drawn: Record<string, string | undefined> = { hebrew: card.hebrew, aramaic: card.aramaic, root: card.hebrew_root, greek: card.greek };
  for (const [i, f] of (d.root_family ?? []).entries()) drawn[`family${i}`] = f.he;
  if (d.everyday?.asked?.he) drawn.asked = d.everyday.asked.he;
  if (d.everyday?.given?.he) drawn.given = d.everyday.given.he;
  // any other word an episode draws letter by letter: design.drawn maps a name to its Hebrew or Greek
  for (const [k, v] of Object.entries(d.drawn ?? {})) drawn[k] = v as string;
  writeGlyphs(ROOT, pub, drawn);

  // ---- sound: effects, music
  sh("python3", [path.join(ROOT, "tools/sfx.py"), pub, String(Math.ceil(total + 2))]);
  const sfx: Timeline["sfx"] = []; // cues live in src/short/storyboard.ts
  let music: Timeline["music"] = null;
  if (spec.music?.file && fs.existsSync(path.resolve(epDir, spec.music.file))) {
    const src = path.resolve(epDir, spec.music.file);
    let ext = path.extname(src);
    const rp = spec.music.repeat as { from: number; to: number; times?: number } | undefined;
    if (rp) {
      // lengthen the track without a new generation: play the bars from..to again (times more) right after
      // `to`, joined with short crossfades. from..to should be whole bars, so the beat carries straight on.
      const n = rp.times ?? 1, x = 0.03;
      const parts = [`[0:a]atrim=0:${rp.to + x},asetpts=PTS-STARTPTS[p0]`];
      for (let i = 1; i <= n; i++) parts.push(`[0:a]atrim=${rp.from}:${rp.to + x},asetpts=PTS-STARTPTS[p${i}]`);
      parts.push(`[0:a]atrim=${rp.to},asetpts=PTS-STARTPTS[p${n + 1}]`);
      let last = "p0";
      for (let i = 1; i <= n + 1; i++) { parts.push(`[${last}][p${i}]acrossfade=d=${x}:c1=tri:c2=tri[j${i}]`); last = `j${i}`; }
      ext = ".wav";
      sh("ffmpeg", ["-y", "-loglevel", "error", "-i", src, "-filter_complex", parts.join(";"), "-map", `[${last}]`, path.join(pub, `music${ext}`)]);
      console.log(`music: bars ${rp.from}-${rp.to}s played ${n + 1} times (+${((rp.to - rp.from) * n).toFixed(1)}s)`);
    } else fs.copyFileSync(src, path.join(pub, `music${ext}`));
    // under water the track plays through a muffled copy of itself
    if (spec.music.underwater) sh("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(pub, `music${ext}`), "-af", "lowpass=f=520,lowpass=f=900,aecho=0.8:0.7:90|170:0.35|0.22", "-c:a", "pcm_s16le", path.join(pub, "music-under.wav")]);
    music = { under: spec.music.underwater ? "music-under.wav" : undefined, src: `music${ext}`, gain: Math.pow(10, (spec.music.gain_db ?? -18) / 20), duck: Math.pow(10, (spec.music.duck_db ?? -8) / 20), start: spec.music.start ?? 0, pre: spec.music.pre_roll_db == null ? undefined : Math.pow(10, spec.music.pre_roll_db / 20) };
  } else {
    music = { src: "pad.wav", gain: Math.pow(10, ((spec.music?.gain_db ?? -20) - 4) / 20) };
  }

  // ---- the real card face and back (npm run card), copied in when present
  for (const [f, key] of [["face.png", "face_src"], ["back.png", "back_src"]] as const) {
    const src = path.join(epDir, "card", f);
    if (!fs.existsSync(src)) { console.warn(`card: no ${f} yet, using the drawn stand-in (npm run card -- ${epId})`); continue; }
    fs.mkdirSync(path.join(pub, "card"), { recursive: true });
    fs.copyFileSync(src, path.join(pub, "card", f));
    (card as any)[key] = `card/${f}`;
    const head = fs.readFileSync(src).subarray(16, 24); (card as any)[key.replace("_src", "_asp")] = head.readUInt32BE(0) / head.readUInt32BE(4);
  }
  // ---- the title card: lift the HYPERTEXT wordmark off the card back it was approved from
  // (card/wordmark-source.png, kept apart so that a new card layout never changes the title card); the aleph-omega emblem is the clean
  // mark (brand/hypertext-mark.png, npm run card), because cutting it out of the card back leaves it ragged.
  // Crops are fractions of the card back (x0, y0, x1, y1); the dark navy is keyed out, the gold kept.
  // Made per build from the fetched art, so like the art itself it is never committed.
  const wmSrc = ["wordmark-source.png", "back.png"].map((f) => path.join(epDir, "card", f)).find((f) => fs.existsSync(f));
  if (String(spec.card?.back_image ?? "").startsWith("brand/") && wmSrc && !wmSrc.endsWith("wordmark-source.png"))
    throw new Error(`title card: card/wordmark-source.png is missing; set card.wordmark_image in the spec and run npm run card -- ${epId}`);
  if (card.back_src && wmSrc) {
    const marks: Record<string, number[]> = { wordmark: [0.195, 0.301, 0.815, 0.366], ...(spec.card?.back_marks ?? {}) };
    delete marks.emblem;
    // gold (red well above blue) or bright highlight
    const key = (gold: number, bright: number) => `255*clip(max((r(X,Y)-b(X,Y)-${gold})/65,(0.3*r(X,Y)+0.59*g(X,Y)+0.11*b(X,Y)-${bright})/40),0,1)`;
    const alphas: Record<string, string> = { wordmark: `${key(25, 175)}*clip(Y/7,0,1)` }; // the curls nearly touch the crop's top edge: fade their halo out before it
    for (const [name, [x0, y0, x1, y1]] of Object.entries(marks)) {
      const out = path.join(pub, "card", `${name}.png`);
      const vf = `crop=iw*${x1 - x0}:ih*${y1 - y0}:iw*${x0}:ih*${y0},scale=iw*2:ih*2:flags=lanczos,unsharp=5:5:0.9,format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='${alphas[name] ?? alphas.wordmark}'`;
      execFileSync("ffmpeg", ["-y", "-v", "error", "-i", wmSrc, "-vf", vf, out]);
      (card as any)[`${name}_src`] = `card/${name}.png`;
    }
    const mark = path.join(ROOT, "brand", "hypertext-mark.png");
    if (!fs.existsSync(mark)) throw new Error(`title card: brand/hypertext-mark.png is missing; run npm run card -- ${epId}`);
    // the mark sits where it does in the 250 x 240 crop of the card back the title card was designed around (here at 4x)
    execFileSync("ffmpeg", ["-y", "-v", "error", "-i", mark, "-vf", "scale=694:-2:flags=lanczos,format=rgba,pad=1000:960:506-iw/2:448-ih/2:color=black@0", "-frames:v", "1", path.join(pub, "card", "emblem.png")]);
    (card as any).emblem_src = "card/emblem.png";
    console.log("card: title card wordmark lifted from the card back, emblem from the clean mark");
  }

  // ---- illustration plates: fetched once into episodes/<id>/art (npm run art), copied in here
  const plates: NonNullable<Timeline["illustrations"]> = [];
  for (const pl of spec.illustrations?.plates ?? []) {
    const art = pl.art ?? pl.id; // `art: <other plate>` brings an earlier plate back (a callback)
    const src = path.join(epDir, "art", `${art}.jpg`);
    if (!fs.existsSync(src)) { console.warn(`art: no ${art}.jpg yet, skipping (npm run art -- ${epId})`); continue; }
    fs.mkdirSync(path.join(pub, "art"), { recursive: true });
    fs.copyFileSync(src, path.join(pub, "art", `${art}.jpg`));
    plates.push({ id: pl.id, src: `art/${art}.jpg`, line: pl.line, from: pl.from, until: pl.until, place: pl.place ?? "upper", caption: pl.caption, echo: pl.art, focus: pl.focus });
  }

  const timeline: Timeline = {
    id: spec.id, title: spec.title, fps: format.fps, width: format.width, height: format.height,
    duration: +total.toFixed(3), durationInFrames: Math.ceil(total * format.fps), segments, warp, sfx, music,
    card, verse: spec.verse, look: spec.look, game: spec.game, design: spec.design ?? {}, narration,
    illustrations: plates,
  };
  fs.writeFileSync(path.join(build, "timeline.json"), JSON.stringify(timeline, null, 2));
  fs.writeFileSync(path.join(pub, "timeline.json"), JSON.stringify(timeline));
  console.log(`timeline: ${total.toFixed(1)}s, ${segments.map((s) => `${s.id} ${(s.end - s.start).toFixed(1)}s`).join(", ")}`);

  const outDir = path.join(ROOT, "out");
  fs.mkdirSync(outDir, { recursive: true });
  if (!flag("no-sheet")) {
  const sheet = await renderContactSheet(ROOT, pub, timeline, path.join(outDir, `${epId}-contact.jpg`));
  console.log(`contact sheet: ${sheet}`);
  }
  if (opt("frames")) {
    const at = opt("frames")!.split(",").map(Number);
    const files = await renderStills(ROOT, pub, timeline, at, path.join(outDir, `${epId}-frames`));
    console.log(`frames: ${files.join(" ")}`);
  }
  if (flag("stills") || opt("frames")) return;
  const draft = flag("draft");
  const range = opt("range")?.split(",").map(Number) as [number, number] | undefined;
  const suffix = (draft ? "-draft" : "") + (range ? `-${range[0]}-${range[1]}` : "");
  // Claude's cloud workspace shares /mnt/project-files with the whole project, so progress goes there
  const progressDir = process.env.HYPERTEXT_PROGRESS_DIR ?? (fs.existsSync("/mnt/project-files/hypertext") ? "/mnt/project-files/hypertext/renders" : outDir);
  const mp4 = await renderShort(ROOT, pub, timeline, path.join(outDir, `${epId}${suffix}.mp4`), {
    draft, range, label: `${epId}${suffix}`,
    progressFile: path.join(progressDir, `${epId}.progress.json`),
  });
  console.log(`video: ${mp4}`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });

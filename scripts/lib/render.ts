import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type { Timeline } from "../../src/types";

let served: string | null = null;

async function serveUrl(root: string, pub: string) {
  if (served) return served;
  served = await bundle({ entryPoint: path.join(root, "src/index.ts"), publicDir: pub });
  return served;
}

/** Use REMOTION_BROWSER if set; in a sandbox that can't download Chrome, fall back to @sparticuz/chromium from npm. */
async function browser(): Promise<string | undefined> {
  if (process.env.REMOTION_BROWSER) return process.env.REMOTION_BROWSER;
  if (process.env.HYPERTEXT_SPARTICUZ !== "1") return undefined;
  const mod: any = await import("@sparticuz/chromium");
  return mod.default.executablePath();
}

async function comp(root: string, pub: string, timeline: Timeline) {
  const serve = await serveUrl(root, pub);
  const browserExecutable = await browser();
  const composition = await selectComposition({ serveUrl: serve, id: "Short", inputProps: { timeline }, browserExecutable });
  return { serve, composition, browserExecutable };
}

export async function renderContactSheet(root: string, pub: string, timeline: Timeline, out: string) {
  const { serve, composition, browserExecutable } = await comp(root, pub, timeline);
  const beats: number[] = [];
  const hook = timeline.segments[0].lines;
  beats.push(hook[0].start + 0.6, hook[0].end - 0.3, (timeline.warp.start + timeline.warp.end) / 2);
  for (const s of timeline.segments.slice(1)) for (const l of s.lines) beats.push((l.start + l.end) / 2);
  beats.push(timeline.duration - 0.5);
  const tmp = path.join(path.dirname(out), ".stills");
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  for (const [i, t] of beats.slice(0, 16).entries()) {
    await renderStill({
      serveUrl: serve, composition, inputProps: { timeline }, browserExecutable,
      frame: Math.min(composition.durationInFrames - 1, Math.round(t * timeline.fps)),
      output: path.join(tmp, `s${String(i).padStart(2, "0")}.jpg`), imageFormat: "jpeg", jpegQuality: 85,
    });
  }
  const n = Math.min(beats.length, 16), cols = 4, rows = Math.ceil(n / cols);
  execFileSync("ffmpeg", ["-y", "-v", "error", "-framerate", "1", "-i", path.join(tmp, "s%02d.jpg"),
    "-vf", `scale=270:480,tile=${cols}x${rows}:padding=6:margin=6:color=black`, "-frames:v", "1", out]);
  return out;
}

export async function renderShort(root: string, pub: string, timeline: Timeline, out: string) {
  const { serve, composition, browserExecutable } = await comp(root, pub, timeline);
  let last = -1;
  await renderMedia({
    serveUrl: serve, composition, inputProps: { timeline }, browserExecutable,
    codec: "h264", crf: 18, audioCodec: "aac", audioBitrate: "192k", outputLocation: out,
    concurrency: Number(process.env.RENDER_CONCURRENCY ?? 4),
    onProgress: ({ progress }) => {
      const p = Math.floor(progress * 10);
      if (p !== last) { last = p; console.log(`render: ${p * 10}%`); }
    },
  });
  return out;
}

/** Single frames at the given seconds, as PNGs: for storyboards and checking a shot. */
export async function renderStills(root: string, pub: string, timeline: Timeline, at: number[], outDir: string) {
  const { serve, composition, browserExecutable } = await comp(root, pub, timeline);
  fs.mkdirSync(outDir, { recursive: true });
  const files: string[] = [];
  for (const t of at) {
    const frame = Math.min(composition.durationInFrames - 1, Math.max(0, Math.round(t * timeline.fps)));
    const output = path.join(outDir, `t${t.toFixed(2).padStart(6, "0")}.png`);
    await renderStill({ serveUrl: serve, composition, inputProps: { timeline }, browserExecutable, frame, output, imageFormat: "png" });
    files.push(output);
  }
  return files;
}

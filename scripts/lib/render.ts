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
export async function browser(): Promise<string | undefined> {
  if (process.env.REMOTION_BROWSER) return process.env.REMOTION_BROWSER;
  if (process.env.HYPERTEXT_SPARTICUZ !== "1") return undefined;
  const mod: any = await import("@sparticuz/chromium");
  return mod.default.executablePath();
}

// The neon worlds need WebGL. HYPERTEXT_GL picks the backend: "angle" uses the GPU on a normal machine; "swangle" draws in software where there is none.
export const GL = { gl: (process.env.HYPERTEXT_GL ?? (process.env.HYPERTEXT_SPARTICUZ === "1" ? "swangle" : "angle")) as "angle" | "swangle" | "angle-egl" };

async function comp(root: string, pub: string, timeline: Timeline) {
  const serve = await serveUrl(root, pub);
  const browserExecutable = await browser();
  const composition = await selectComposition({ serveUrl: serve, id: "Short", inputProps: { timeline }, browserExecutable, chromiumOptions: GL });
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
      serveUrl: serve, composition, inputProps: { timeline }, browserExecutable, chromiumOptions: GL,
      frame: Math.min(composition.durationInFrames - 1, Math.round(t * timeline.fps)),
      output: path.join(tmp, `s${String(i).padStart(2, "0")}.jpg`), imageFormat: "jpeg", jpegQuality: 85,
    });
  }
  const n = Math.min(beats.length, 16), cols = 4, rows = Math.ceil(n / cols);
  execFileSync("ffmpeg", ["-y", "-v", "error", "-framerate", "1", "-i", path.join(tmp, "s%02d.jpg"),
    "-vf", `scale=270:480,tile=${cols}x${rows}:padding=6:margin=6:color=black`, "-frames:v", "1", out]);
  return out;
}

export type RenderOpts = {
  /** Fast check render: half resolution, fast encoder, higher crf. */
  draft?: boolean;
  /** Only these seconds of the video, [from, to]. */
  range?: [number, number];
  /** Where to keep the live progress file (JSON). */
  progressFile: string;
  label: string;
};

/** Live progress: written about once a second while a render runs, so nobody waits on a blind timeline. */
function progressWriter(file: string, label: string, mode: string, total: number, fps: number, out: string) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const t0 = Date.now();
  let lastWrite = 0, lastLog = -1, frames = 0;
  // a fresh file for every render, full or draft, so the shared path never shows an older run
  write0();
  function write0() { fs.writeFileSync(file, JSON.stringify({ label, mode, output: out, total_frames: total, fps, started_at: new Date(t0).toISOString(), updated_at: new Date(t0).toISOString(), stage: "starting", percent: 0 }, null, 2)); }
  const write = (state: Record<string, unknown>, force = false) => {
    const now = Date.now();
    if (!force && now - lastWrite < 1000) return;
    lastWrite = now;
    const tmp = file + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify({ label, mode, output: out, total_frames: total, fps, started_at: new Date(t0).toISOString(), updated_at: new Date(now).toISOString(), ...state }, null, 2));
    fs.renameSync(tmp, file);
  };
  return {
    update(p: { renderedFrames: number; encodedFrames: number; progress: number; stitchStage: string; renderedDoneIn: number | null }) {
      const elapsed = (Date.now() - t0) / 1000;
      frames = p.renderedFrames;
      const stage = p.renderedDoneIn === null ? "rendering frames" : p.stitchStage === "muxing" ? "muxing audio" : "encoding";
      // projected finish from the measured frame rate so far; encoding trails rendering closely
      const rate = p.renderedFrames > 0 ? p.renderedFrames / elapsed : 0;
      const left = rate > 0 ? Math.max(0, (total - p.renderedFrames) / rate) + Math.max(0, (p.renderedFrames - p.encodedFrames) / Math.max(rate, 1)) : null;
      const percent = Math.round(p.progress * 1000) / 10;
      write({ stage, percent, rendered_frames: p.renderedFrames, encoded_frames: p.encodedFrames,
        frames_per_second: Math.round(rate * 100) / 100, elapsed_s: Math.round(elapsed),
        eta_s: left === null ? null : Math.round(left), finish_by: left === null ? null : new Date(Date.now() + left * 1000).toISOString() });
      const step = Math.floor(percent / 5);
      if (step !== lastLog) {
        lastLog = step;
        const eta = left === null ? "?" : `${Math.floor(left / 60)}m${String(Math.round(left % 60)).padStart(2, "0")}s`;
        console.log(`render: ${percent.toFixed(0)}% · ${stage} · ${p.renderedFrames}/${total} frames · ${rate.toFixed(1)} fps · ${Math.round(elapsed)}s elapsed · ~${eta} left`);
      }
    },
    done() { write({ stage: "done", percent: 100, rendered_frames: frames, encoded_frames: frames, elapsed_s: Math.round((Date.now() - t0) / 1000), eta_s: 0 }, true); },
    failed(e: unknown) { write({ stage: "failed", error: String(e instanceof Error ? e.message : e), elapsed_s: Math.round((Date.now() - t0) / 1000) }, true); },
  };
}

export async function renderShort(root: string, pub: string, timeline: Timeline, out: string, opts: RenderOpts) {
  const { serve, composition, browserExecutable } = await comp(root, pub, timeline);
  const last = composition.durationInFrames - 1;
  const frameRange: [number, number] | undefined = opts.range
    ? [Math.max(0, Math.round(opts.range[0] * timeline.fps)), Math.min(last, Math.round(opts.range[1] * timeline.fps))]
    : undefined;
  const total = frameRange ? frameRange[1] - frameRange[0] + 1 : composition.durationInFrames;
  const prog = progressWriter(opts.progressFile, opts.label, (opts.draft ? "draft" : "full") + (opts.range ? ` ${opts.range[0]}-${opts.range[1]}s` : ""), total, timeline.fps, out);
  console.log(`render: ${total} frames${opts.draft ? " (draft, 540x960)" : ""}; progress in ${opts.progressFile}`);
  try {
    await renderMedia({
      serveUrl: serve, composition, inputProps: { timeline }, browserExecutable, chromiumOptions: GL, timeoutInMilliseconds: 180000,
      codec: "h264", audioCodec: "aac", audioBitrate: "192k", outputLocation: out,
      crf: opts.draft ? 30 : 18,
      ...(opts.draft ? { scale: 0.5, x264Preset: "ultrafast" as const, jpegQuality: 70 } : {}),
      ...(frameRange ? { frameRange } : {}),
      concurrency: Number(process.env.RENDER_CONCURRENCY ?? 4),
      onProgress: (p) => prog.update(p),
    });
  } catch (e) {
    prog.failed(e);
    throw e;
  }
  prog.done();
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
    await renderStill({ serveUrl: serve, composition, inputProps: { timeline }, browserExecutable, chromiumOptions: GL, frame, output, imageFormat: "png" });
    files.push(output);
  }
  return files;
}

/**
 * Many small check frames at once, on one sheet, from the last build's timing (no new build):
 *   npx tsx scripts/frames.ts 004-deep 3,10.5,42            seconds
 *   npx tsx scripts/frames.ts 004-deep 30:60:2              from:to:step
 * Writes out/<id>-sheet.jpg. The times are printed in the same order.
 */
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { browser, GL } from "./lib/render";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), ".."), [ep, spec, w = "300", cols = "8"] = process.argv.slice(2);
const pub = path.join(ROOT, "episodes", ep, ".build/public"), timeline = JSON.parse(fs.readFileSync(path.join(pub, "timeline.json"), "utf8"));
const at = spec.includes(":") ? (() => { const [a, b, s] = spec.split(":").map(Number); return Array.from({ length: Math.floor((b - a) / s) + 1 }, (_, i) => a + i * s); })() : spec.split(",").map(Number);
const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), publicDir: pub }), browserExecutable = await browser();
const pool = await Promise.all([0, 1, 2, 3].slice(0, at.length).map(() => openBrowser("chrome", { browserExecutable, chromiumOptions: GL })));
const composition = await selectComposition({ serveUrl, id: "Short", inputProps: { timeline }, puppeteerInstance: pool[0] });
const dir = path.join(ROOT, "out", ".sheet"); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
let next = 0; const files: string[] = [];
await Promise.all(pool.map(async (puppeteerInstance) => {
  while (next < at.length) {
    const i = next++, output = path.join(dir, `${String(i).padStart(3, "0")}.jpg`); files[i] = output;
    await renderStill({ serveUrl, composition, inputProps: { timeline }, puppeteerInstance, frame: Math.min(composition.durationInFrames - 1, Math.round(at[i] * timeline.fps)), output, imageFormat: "jpeg", jpegQuality: 88, logLevel: "error" });
  }
}));
await Promise.all(pool.map((b) => b.close({ silent: true })));
const n = Math.min(+cols, at.length), rows = Math.ceil(at.length / n);
execFileSync("ffmpeg", ["-y", "-v", "error", "-framerate", "1", "-i", path.join(dir, "%03d.jpg"), "-vf", `scale=${w}:-1,tile=${n}x${rows}:padding=4`, "-frames:v", "1", path.join(ROOT, "out", `${ep}-sheet.jpg`)]);
console.log(`out/${ep}-sheet.jpg: ${at.map((x) => x.toFixed(1)).join(" ")}`); process.exit(0);

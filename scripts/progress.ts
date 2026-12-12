/**
 * How far is a render?  npm run progress -- 001-wisdom [--watch]
 * Reads out/<id>.progress.json (or $HYPERTEXT_PROGRESS_DIR/<id>.progress.json), written by the build.
 */
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith("--"));
if (!id) { console.error("usage: npm run progress -- <episode-id> [--watch]"); process.exit(1); }
const dir = process.env.HYPERTEXT_PROGRESS_DIR ?? (fs.existsSync("/mnt/project-files/hypertext") ? "/mnt/project-files/hypertext/renders" : path.join(process.cwd(), "out"));
const file = path.join(dir, `${id}.progress.json`);

function show() {
  if (!fs.existsSync(file)) { console.log(`no render progress yet (${file})`); return false; }
  const p = JSON.parse(fs.readFileSync(file, "utf8"));
  const eta = p.eta_s == null ? "?" : `${Math.floor(p.eta_s / 60)}m${String(p.eta_s % 60).padStart(2, "0")}s`;
  const age = Math.round((Date.now() - Date.parse(p.updated_at)) / 1000);
  console.log(`${p.label} (${p.mode ?? "full"}): ${p.stage} ${p.percent ?? "?"}% · ${p.rendered_frames ?? "?"}/${p.total_frames} frames · ${p.frames_per_second ?? "?"} fps · ${p.elapsed_s}s elapsed · ~${eta} left${p.finish_by ? ` (by ${new Date(p.finish_by).toLocaleTimeString()})` : ""} · updated ${age}s ago`);
  if (age > 60 && p.stage !== "done" && p.stage !== "failed") console.log("  (no update for a minute: the render may have stopped)");
  return p.stage === "done" || p.stage === "failed";
}

if (args.includes("--watch")) {
  const tick = () => { if (!show()) setTimeout(tick, 5000); };
  tick();
} else show();

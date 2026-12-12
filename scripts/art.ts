/**
 * Illustrations: fetch the episode's illustration plates into episodes/<id>/art/.
 *
 *   npm run art -- 001-wisdom --print                 list the plates and their full prompts (style added)
 *   npm run art -- 001-wisdom --manifest links.json   download plates: links.json maps plate id → image link
 *
 * The plates are made with any image model whose developer is from a NATO country (the spec
 * names the one used). Claude makes them through the ElevenLabs connector and writes a manifest
 * of the download links, which are signed and expire, so the manifest is never committed.
 * Each plate is stored as a 1600px JPEG, which is what the build copies into the render.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import YAML from "yaml";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const args = process.argv.slice(2);
const ep = args.find((a) => !a.startsWith("--"));
const opt = (k: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
if (!ep) throw new Error("usage: npm run art -- <episode-id> [--print | --manifest <links.json>]");
const epDir = path.join(ROOT, "episodes", ep);
const spec = YAML.parse(fs.readFileSync(path.join(epDir, "spec.yaml"), "utf8"));
const ill = spec.illustrations;
if (!ill?.plates?.length) throw new Error("spec has no illustrations.plates");
ill.plates = ill.plates.filter((p: { art?: string }) => !p.art); // callbacks reuse another plate's image

const fullPrompt = (p: { prompt: string }) => `${p.prompt.trim()} ${String(ill.style ?? "").trim()}`.trim();

if (args.includes("--print") || !opt("manifest")) {
  console.log(`model: ${ill.model}\n`);
  for (const p of ill.plates) console.log(`${p.id}  [${p.line}${p.from ? ` @ ${p.from}` : ""}]\n  ${fullPrompt(p)}\n`);
  process.exit(0);
}

const links: Record<string, string> = JSON.parse(fs.readFileSync(path.resolve(opt("manifest")!), "utf8"));
const out = path.join(epDir, "art");
fs.mkdirSync(out, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "art-"));
  for (const p of ill.plates) {
    const url = links[p.id];
    if (!url) { console.warn(`  ${p.id}: no link in the manifest, skipped`); continue; }
    if (!/^https:\/\//.test(url)) throw new Error(`${p.id}: link must be https`);
    const raw = path.join(tmp, `${p.id}.img`);
    // curl, not fetch: curl follows the machine's proxy settings
    execFileSync("curl", ["-sSfL", "--retry", "2", "-o", raw, url], { stdio: ["ignore", "inherit", "inherit"] });
    const dst = path.join(out, `${p.id}.jpg`);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", raw, "-vf", "scale='min(1600,iw)':-2", "-q:v", "3", dst]);
    console.log(`  ${p.id} → art/${p.id}.jpg`);
  }
fs.rmSync(tmp, { recursive: true, force: true });

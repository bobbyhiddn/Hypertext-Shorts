/**
 * Music bed: fetch the episode's music track into episodes/<id>/music/.
 *
 *   npm run music -- 001-wisdom --print          show the model and the full prompt
 *   npm run music -- 001-wisdom --url <link>     download the made track to spec.music.file
 *   npm run music -- 001-wisdom --suno <share link>   fetch a track made by hand in Suno
 *        (a suno.com/song/<id> or suno.com/s/<code> share link; the song must be public or shared)
 *
 * The track is made once with ElevenLabs Music (the spec names the model and keeps the prompt).
 * Claude makes it through the ElevenLabs connector; the download link is signed and expires, so
 * it is passed on the command line and never written into the repo.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import YAML from "yaml";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const args = process.argv.slice(2);
const ep = args.find((a) => !a.startsWith("--") && !/^https:/.test(a));
const opt = (k: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
if (!ep) throw new Error("usage: npm run music -- <episode-id> [--print | --url <link>]");
const epDir = path.join(ROOT, "episodes", ep);
const m = YAML.parse(fs.readFileSync(path.join(epDir, "spec.yaml"), "utf8")).music ?? {};
const suno = opt("suno");
const url = suno ? sunoAudio(suno) : opt("url");
if (!url) {
  console.log(`model: ${m.model ?? "(none)"}\nlength: ${m.duration_s ?? "?"} s\n\n${String(m.prompt ?? "(no prompt)").trim()}`);
  process.exit(0);
}
if (!/^https:\/\//.test(url)) throw new Error("link must be https");

/** Turn a Suno share link into the song's mp3 on Suno's own CDN. */
function sunoAudio(link: string): string {
  let u = new URL(link);
  if (!/(^|\.)suno\.(com|ai)$/.test(u.hostname)) throw new Error("not a Suno link");
  if (u.pathname.startsWith("/s/")) {
    // short share link: follow its redirect to /song/<id>
    const final = execFileSync("curl", ["-sSL", "-o", "/dev/null", "-w", "%{url_effective}", link], { encoding: "utf8" });
    u = new URL(final);
  }
  const id = u.pathname.match(/\/song\/([0-9a-f-]{36})/i)?.[1];
  if (!id) throw new Error(`no song id in ${u.hostname}${u.pathname}`);
  return `https://cdn1.suno.ai/${id}.mp3`;
}
if (!m.file) throw new Error("set music.file in the spec first");
const dst = path.resolve(epDir, m.file);
fs.mkdirSync(path.dirname(dst), { recursive: true });
// curl, not fetch: curl follows the machine's proxy settings
execFileSync("curl", ["-sSfL", "--retry", "2", "-o", dst, url], { stdio: ["ignore", "inherit", "inherit"] });
console.log(`  → ${path.relative(ROOT, dst)}`);

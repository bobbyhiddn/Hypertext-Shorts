/**
 * Card art: fetch the real Hypertext Towerfall card face and card back for an episode.
 *
 *   npm run card -- 004-deep
 *
 * The cards come from the current layout (poker size, 5:7), which lives in the private site repo under
 * brand/cards/: <word>-face.png for the episode's card and card-back.png for every episode. The spec names
 * them in card.face_image and card.back_image. Saved to episodes/<id>/card/face.png and back.png.
 *   - A path that starts with brand/ is read from the site repo: a local checkout at HYPERTEXT_SITE_REPO, else
 *     GitHub with GITHUB_TOKEN. Any other path is an old-layout picture in the Hypertext repo (HYPERTEXT_REPO,
 *     else GitHub's LFS host); only episodes made before the new layout still name one.
 *   - The print file of the back has a flat near-black strip on its edges, which reads as a mistake on screen.
 *     Only that flat strip is trimmed. Nothing is stretched, and no art is cropped.
 *   - card.wordmark_image is the older card back that the title card's gold HYPERTEXT is lifted from. It is saved
 *     as card/wordmark-source.png, so a new layout never changes the title card.
 *
 * It also fetches the clean aleph-omega mark for the title card to brand/hypertext-mark.png (site repo).
 *
 * The card art is © Micah Alexander Longmire, CC BY-NC-SA 4.0 (see LICENSE-CONTENT.md in the Hypertext repo).
 * It stays out of this repo (gitignored) and is fetched for each build.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import YAML from "yaml";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const ep = process.argv.slice(2).find((a) => !a.startsWith("--"));
if (!ep) throw new Error("usage: npm run card -- <episode-id>");
const epDir = path.join(ROOT, "episodes", ep);
const card = YAML.parse(fs.readFileSync(path.join(epDir, "spec.yaml"), "utf8")).card ?? {};
const env = process.env, token = env.GITHUB_TOKEN ? ["-H", `Authorization: Bearer ${env.GITHUB_TOKEN}`] : [];
const checkout = (dir?: string) => (dir ? path.resolve(ROOT, dir) : null);
const site = checkout(env.HYPERTEXT_SITE_REPO), game = checkout(env.HYPERTEXT_REPO);
fs.mkdirSync(path.join(epDir, "card"), { recursive: true });
fs.mkdirSync(path.join(ROOT, "brand"), { recursive: true });

const isPng = (f: string) => fs.existsSync(f) && fs.readFileSync(f).subarray(0, 4).toString("hex") === "89504e47";
const curl = (dst: string, url: string, head: string[]) => {
  try { execFileSync("curl", ["-sSfL", "--retry", "2", ...head, "-o", dst, url], { stdio: ["ignore", "ignore", "inherit"] }); return isPng(dst); } catch { return false; }
};

/** Fetch to a side file first, so a failed download never costs us the copy we have. */
function fetchPng(rel: string, dst: string) {
  const inSite = rel.startsWith("brand/"), local = inSite ? site : game, tmp = `${dst}.part`;
  const ok = local && isPng(path.join(local, rel)) ? (fs.copyFileSync(path.join(local, rel), tmp), true)
    : inSite ? curl(tmp, `https://api.github.com/repos/${env.HYPERTEXT_SITE_GITHUB ?? "bobbyhiddn/Hypertext-Site"}/contents/${rel}?ref=main`, ["-H", "Accept: application/vnd.github.raw", ...token])
    // anonymous first (public repo); then with GITHUB_TOKEN for a private one
    : [[], token].some((h) => curl(tmp, `https://media.githubusercontent.com/media/${env.HYPERTEXT_GITHUB ?? "bobbyhiddn/Hypertext"}/${env.HYPERTEXT_BRANCH ?? "main"}/${rel}`, h));
  if (ok) fs.renameSync(tmp, dst);
  else {
    fs.rmSync(tmp, { force: true });
    if (!isPng(dst)) throw new Error(`card: could not fetch ${rel}. Set ${inSite ? "HYPERTEXT_SITE_REPO to a checkout of the site repo" : "HYPERTEXT_REPO to a checkout (with Git LFS pulled)"}, or GITHUB_TOKEN`);
    console.warn(`card: could not fetch ${rel}; keeping the ${path.relative(ROOT, dst)} already here`);
  }
  console.log(`card: ${rel} → ${path.relative(ROOT, dst)}`);
}

/** Cut a flat one-colour strip off the edges (the print file's side strips), and nothing else. */
function trimFlat(f: string) {
  const head = fs.readFileSync(f).subarray(16, 24), w = head.readUInt32BE(0), h = head.readUInt32BE(4);
  const px = execFileSync("ffmpeg", ["-v", "error", "-i", f, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 1 << 28 });
  const flat = (x: number, y: number) => [0, 1, 2].every((c) => Math.abs(px[(y * w + x) * 3 + c] - px[c]) <= 4);
  const col = (x: number) => { for (let y = 0; y < h; y++) if (!flat(x, y)) return false; return true; };
  const row = (y: number) => { for (let x = 0; x < w; x++) if (!flat(x, y)) return false; return true; };
  let l = 0, r = w, t = 0, b = h;
  while (l < w / 8 && col(l)) l++; while (r > w - w / 8 && col(r - 1)) r--; while (t < h / 8 && row(t)) t++; while (b > h - h / 8 && row(b - 1)) b--;
  if (r - l === w && b - t === h) return;
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", f, "-vf", `crop=${r - l}:${b - t}:${l}:${t}:exact=1`, "-pix_fmt", "rgb24", `${f}.trim.png`]); fs.renameSync(`${f}.trim.png`, f);
  console.log(`card: trimmed the flat edge strip: left ${l}, right ${w - r}, top ${t}, bottom ${h - b} px → ${r - l} x ${b - t}`);
}

for (const [field, name] of [["face_image", "face.png"], ["back_image", "back.png"], ["wordmark_image", "wordmark-source.png"]] as const) {
  const rel: string | undefined = card[field];
  if (!rel) { if (name !== "wordmark-source.png") console.log(`card: no card.${field} in the spec, skipping`); continue; }
  const dst = path.join(epDir, "card", name);
  fetchPng(rel, dst);
  if (name === "back.png") trimFlat(dst);
}
fetchPng("brand/hypertext-mark.png", path.join(ROOT, "brand", "hypertext-mark.png"));

/**
 * Card art: fetch the real Hypertext Towerfall card face and card back for an episode.
 *
 *   npm run card -- 001-wisdom
 *
 * Reads card.face_image and card.back_image (paths inside the Hypertext repo) from the spec and saves
 * them to episodes/<id>/card/face.png and back.png. Uses a local checkout when HYPERTEXT_REPO points
 * at one (with Git LFS pulled); otherwise downloads from GitHub's LFS media host, sending GITHUB_TOKEN
 * if it is set (needed while the Hypertext repo is private).
 *
 * The card art is © Micah Alexander Longmire, CC BY-NC-SA 4.0 (see LICENSE-CONTENT.md in the
 * Hypertext repo). It stays out of this repo (gitignored) and is fetched for each build.
 *
 * It also fetches the clean aleph-omega mark for the title card to brand/hypertext-mark.png, from the
 * private site repo: a local checkout at HYPERTEXT_SITE_REPO, else GitHub with GITHUB_TOKEN.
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
const owner = process.env.HYPERTEXT_GITHUB ?? "bobbyhiddn/Hypertext";
const branch = process.env.HYPERTEXT_BRANCH ?? "main";
const repo = process.env.HYPERTEXT_REPO ? path.resolve(ROOT, process.env.HYPERTEXT_REPO) : null;
fs.mkdirSync(path.join(epDir, "card"), { recursive: true });

const isPng = (f: string) => fs.existsSync(f) && fs.readFileSync(f).subarray(0, 4).toString("hex") === "89504e47";

for (const [field, name] of [["face_image", "face.png"], ["back_image", "back.png"]] as const) {
  const rel: string | undefined = card[field];
  if (!rel) { console.log(`card: no card.${field} in the spec, skipping`); continue; }
  const dst = path.join(epDir, "card", name);
  const local = repo ? path.join(repo, rel) : null;
  if (local && isPng(local)) {
    fs.copyFileSync(local, dst);
  } else {
    const url = `https://media.githubusercontent.com/media/${owner}/${branch}/${rel}`;
    const get = (auth: string[]) => {
      try { execFileSync("curl", ["-sSfL", "--retry", "2", ...auth, "-o", dst, url], { stdio: ["ignore", "ignore", "inherit"] }); return true; }
      catch { return false; }
    };
    // anonymous first (public repo); then with GITHUB_TOKEN for a private one
    if (!get([]) && !(process.env.GITHUB_TOKEN && get(["-H", `Authorization: Bearer ${process.env.GITHUB_TOKEN}`])))
      throw new Error(`card: could not download ${rel} from ${owner}`);
  }
  if (!isPng(dst)) throw new Error(`card: ${rel} did not come down as a PNG (is Git LFS pulled, or is the repo private without GITHUB_TOKEN?)`);
  console.log(`card: ${rel} → ${path.relative(ROOT, dst)}`);
}

const mark = path.join(ROOT, "brand", "hypertext-mark.png"), site = process.env.HYPERTEXT_SITE_REPO;
fs.mkdirSync(path.dirname(mark), { recursive: true });
if (site && isPng(path.resolve(ROOT, site, "brand/hypertext-mark.png"))) fs.copyFileSync(path.resolve(ROOT, site, "brand/hypertext-mark.png"), mark);
else if (!isPng(mark)) {
  const url = `https://api.github.com/repos/${process.env.HYPERTEXT_SITE_GITHUB ?? "bobbyhiddn/Hypertext-Site"}/contents/brand/hypertext-mark.png?ref=main`;
  try { execFileSync("curl", ["-sSfL", "--retry", "2", "-H", "Accept: application/vnd.github.raw", ...(process.env.GITHUB_TOKEN ? ["-H", `Authorization: Bearer ${process.env.GITHUB_TOKEN}`] : []), "-o", mark, url], { stdio: ["ignore", "ignore", "inherit"] }); } catch { /* checked below */ }
}
if (!isPng(mark)) { fs.rmSync(mark, { force: true }); throw new Error("card: could not fetch the clean mark; set HYPERTEXT_SITE_REPO to a checkout of the site repo, or GITHUB_TOKEN"); }
console.log("card: clean mark → brand/hypertext-mark.png");

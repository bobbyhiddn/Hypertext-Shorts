/**
 * Word timing for one line, relative to the start of its clip.
 * Best source first: ElevenLabs character timing, then whisper.cpp, then an estimate.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Voiced } from "./voice";

type Rel = { words: { w: string; s: number; e: number }[]; timing: "aligned" | "estimated" };

const tokens = (text: string) => text.split(/\s+/).filter(Boolean);
const weight = (w: string) => Math.max(1, w.replace(/[^\p{L}\p{N}]/gu, "").length) + (/[.,:;!?]$/.test(w) ? 3 : 0);

/** Spread words over [s, e] in proportion to their length, with a little extra after punctuation. */
function estimate(words: string[], s: number, e: number): Rel["words"] {
  const total = words.reduce((a, w) => a + weight(w), 0);
  let t = s;
  return words.map((w) => {
    const d = ((e - s) * weight(w)) / total;
    const out = { w, s: t, e: t + d * 0.92 };
    t += d;
    return out;
  });
}

function fromChars(display: string[], chars: NonNullable<Voiced["chars"]>, dur: number): Rel["words"] | null {
  // Group the spoken characters into words; use them directly when counts line up.
  const spoken: { s: number; e: number }[] = [];
  let cur: { s: number; e: number } | null = null;
  for (const ch of chars) {
    if (/\s/.test(ch.c)) { if (cur) spoken.push(cur); cur = null; continue; }
    cur = cur ? { s: cur.s, e: ch.e } : { s: ch.s, e: ch.e };
  }
  if (cur) spoken.push(cur);
  if (spoken.length === display.length) return display.map((w, i) => ({ w, ...spoken[i] }));
  if (!spoken.length) return null;
  return estimate(display, spoken[0].s, Math.min(dur, spoken[spoken.length - 1].e));
}

function whisper(display: string[], file: string, dur: number): Rel["words"] | null {
  const bin = process.env.WHISPER_CPP_BIN, model = process.env.WHISPER_MODEL;
  if (!bin || !model || !fs.existsSync(bin) || !fs.existsSync(model)) return null;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "align-"));
  const wav16 = path.join(tmp, "in.wav");
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", file, "-ar", "16000", "-ac", "1", wav16]);
  execFileSync(bin, ["-m", model, "-f", wav16, "-ml", "1", "-sow", "-oj", "-of", path.join(tmp, "out"), "-np"], { stdio: "ignore" });
  const j = JSON.parse(fs.readFileSync(path.join(tmp, "out.json"), "utf8"));
  const heard = (j.transcription ?? [])
    .map((x: any) => ({ t: String(x.text).trim(), s: x.offsets.from / 1000, e: x.offsets.to / 1000 }))
    .filter((x: any) => x.t);
  fs.rmSync(tmp, { recursive: true, force: true });
  if (heard.length === display.length) return display.map((w, i) => ({ w, s: heard[i].s, e: heard[i].e }));
  if (!heard.length) return null;
  // Phonetic spellings can change the word count; keep whisper's speech bounds and spread the display words.
  return estimate(display, heard[0].s, Math.min(dur, heard[heard.length - 1].e));
}

export function wordTimes(text: string, v: Voiced & { file: string }, pubDir?: string): Rel {
  const display = tokens(text);
  if (v.chars) {
    const w = fromChars(display, v.chars, v.duration);
    if (w) return { words: w, timing: "aligned" };
  }
  const dir = pubDir ?? process.env.HYPERTEXT_PUB ?? "";
  const w = dir ? whisper(display, path.join(dir, v.file), v.duration) : null;
  if (w) return { words: w, timing: "aligned" };
  return { words: estimate(display, 0.02, v.duration - 0.05), timing: "estimated" };
}

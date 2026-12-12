/**
 * One narration take for an episode: narration/take.mp3 + narration/take.words.json.
 *
 *   npm run take -- 001-wisdom --print
 *       print the take script (every line's `say`, with pause tags) to paste anywhere
 *   npm run take -- 001-wisdom
 *       generate it with your ElevenLabs voice (ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID in .env);
 *       word timings come back with the audio
 *   npm run take -- 001-wisdom --audio-url <link> --words-url <link>
 *       fetch a take that was made elsewhere (for example by Claude through the ElevenLabs
 *       connector, which hands back download links for the audio and its Scribe word timings)
 *
 * Links and keys are used once and never written to the repo.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

function loadEnv() {
  const f = path.join(ROOT, ".env");
  if (!fs.existsSync(f)) return;
  for (const raw of fs.readFileSync(f, "utf8").split("\n")) {
    const m = raw.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && m[2] !== "" && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
  }
}

/** The whole script as one string: segments in format order, [pause] between lines, [long pause] between segments. */
export function takeScript(spec: any, format: any) {
  const out: string[] = [];
  const pauses = spec.voice?.take_pauses !== false;
  for (const seg of format.segments) {
    for (const [i, l] of (spec.script[seg.id] as any[]).entries()) {
      if (out.length && pauses) out.push(i === 0 && seg.id !== "hook" ? "[long pause]" : "[pause]");
      out.push(l.say ?? l.text);
    }
  }
  return out.join(" ");
}

const curl = (url: string, out: string) => execFileSync("curl", ["-sSfL", "--retry", "2", "-o", out, url], { stdio: ["ignore", "inherit", "inherit"] });

type W = { text: string; start: number; end: number };

function wordsFromScribe(file: string): W[] {
  const j = JSON.parse(fs.readFileSync(file, "utf8"));
  const list = Array.isArray(j) ? j : j.words ?? j.transcripts?.[0]?.words ?? [];
  return list.filter((w: any) => (w.type ?? "word") === "word").map((w: any) => ({ text: String(w.text), start: +w.start, end: +w.end }));
}

function wordsFromAlignment(a: { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] }): W[] {
  const out: W[] = [];
  let cur: W | null = null;
  a.characters.forEach((c, i) => {
    if (/\s/.test(c)) { if (cur) out.push(cur); cur = null; return; }
    if (cur) { cur.text += c; cur.end = a.character_end_times_seconds[i]; }
    else cur = { text: c, start: a.character_start_times_seconds[i], end: a.character_end_times_seconds[i] };
  });
  if (cur) out.push(cur);
  return out;
}

async function main() {
  loadEnv();
  const args = process.argv.slice(2);
  const epId = args.find((a) => !a.startsWith("--"));
  const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
  if (!epId) throw new Error("usage: npm run take -- <episode> [--print | --audio-url <link> --words-url <link>]");
  const epDir = path.join(ROOT, "episodes", epId);
  const spec = YAML.parse(fs.readFileSync(path.join(epDir, "spec.yaml"), "utf8"));
  const format = YAML.parse(fs.readFileSync(path.join(ROOT, "formats", `${spec.format}.yaml`), "utf8"));
  const script = takeScript(spec, format);
  if (args.includes("--print")) { console.log(script); return; }

  const dir = path.join(epDir, "narration");
  fs.mkdirSync(dir, { recursive: true });
  const audio = path.join(dir, "take.mp3"), wordsOut = path.join(dir, "take.words.json");
  let words: W[];
  let source: string;

  if (opt("audio-url")) {
    curl(opt("audio-url")!, audio);
    if (!opt("words-url")) throw new Error("--audio-url needs --words-url (the Scribe word timings for the same audio)");
    const tmp = path.join(dir, ".words.tmp.json");
    curl(opt("words-url")!, tmp);
    words = wordsFromScribe(tmp);
    fs.rmSync(tmp);
    source = opt("source") ?? "fetched take with Scribe word timings";
  } else {
    const key = process.env.ELEVENLABS_API_KEY, voice = process.env.ELEVENLABS_VOICE_ID;
    if (!key || !voice) throw new Error("set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID in .env, or pass --audio-url and --words-url");
    const model = spec.voice?.elevenlabs_model ?? "eleven_v4";
    console.log(`take: generating ${script.length} characters with ${model}`);
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({ text: script, model_id: model }),
    });
    if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const data: any = await res.json();
    fs.writeFileSync(audio, Buffer.from(data.audio_base64, "base64"));
    words = wordsFromAlignment(data.alignment ?? data.normalized_alignment);
    source = `ElevenLabs ${model}, character timings`;
  }
  const dur = parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audio], { encoding: "utf8" }));
  fs.writeFileSync(wordsOut, JSON.stringify({ source, duration: dur, words }, null, 0).replace(/\},\{/g, "},\n{"));
  console.log(`take: ${path.relative(ROOT, audio)} (${dur.toFixed(1)}s), ${words.length} timed words`);
  console.log("Listen, and once you're happy with it, commit narration/take.* so the episode rebuilds exactly.");
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });

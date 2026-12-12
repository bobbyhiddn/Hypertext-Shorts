/**
 * Narration backends. Every line ends up as public/voice-<id>.wav.
 * Precedence per line: a hand-made file in episodes/<id>/narration/, then the cache, then the backend.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export type Voiced = {
  file: string; // name inside public/
  duration: number;
  source: string;
  // character timing from ElevenLabs, relative to the clip
  chars?: { c: string; s: number; e: number }[];
};

type Line = { id: string; text: string; say?: string };

const hash = (s: string) => createHash("sha1").update(s).digest("hex").slice(0, 12);

function ffprobeDuration(f: string) {
  return parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], { encoding: "utf8" }));
}

/** Convert to 44.1 kHz mono WAV, trimming leading and trailing silence unless keepEdges. */
function normalize(src: string, dst: string, keepEdges: boolean) {
  const trim = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse";
  const filters = [keepEdges ? null : trim, "loudnorm=I=-16:TP=-1.5:LRA=11"].filter(Boolean).join(",");
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", src, "-af", filters, "-ar", "44100", "-ac", "1", dst]);
}

async function elevenlabs(text: string, outMp3: string) {
  const key = process.env.ELEVENLABS_API_KEY, voice = process.env.ELEVENLABS_VOICE_ID;
  if (!key || !voice) throw new Error("voice.backend is elevenlabs: set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID in .env");
  const model = process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2";
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ text, model_id: model }),
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data: any = await res.json();
  fs.writeFileSync(outMp3, Buffer.from(data.audio_base64, "base64"));
  const a = data.alignment;
  const chars = a ? a.characters.map((c: string, i: number) => ({ c, s: a.character_start_times_seconds[i], e: a.character_end_times_seconds[i] })) : undefined;
  fs.writeFileSync(outMp3 + ".json", JSON.stringify(chars ?? null));
}

export async function narrate(o: { lines: Line[]; backend: string; spec: any; epDir: string; cache: string; pub: string; root: string }) {
  const out: Record<string, Voiced> = {};
  const voiceName = o.backend === "elevenlabs" ? process.env.ELEVENLABS_VOICE_ID ?? "" : o.spec.voice?.voice ?? "";
  const pending: { line: Line; raw: string }[] = [];

  for (const line of o.lines) {
    const dst = path.join(o.pub, `voice-${line.id}.wav`);
    const handmade = ["wav", "mp3", "m4a", "flac"].map((e) => path.join(o.epDir, "narration", `${line.id}.${e}`)).find(fs.existsSync);
    if (handmade) {
      normalize(handmade, dst, false);
      out[line.id] = { file: path.basename(dst), duration: ffprobeDuration(dst), source: `file ${path.basename(handmade)}` };
      continue;
    }
    if (o.backend === "file") throw new Error(`voice.backend is file but narration/${line.id}.wav is missing`);
    const key = hash([o.backend, voiceName, line.say ?? line.text].join("|"));
    const ext = o.backend === "elevenlabs" ? "mp3" : "wav";
    const raw = path.join(o.cache, `${line.id}-${key}.${ext}`);
    if (!fs.existsSync(raw)) pending.push({ line, raw });
    out[line.id] = { file: path.basename(dst), duration: 0, source: o.backend };
  }

  if (pending.length) {
    console.log(`voice: generating ${pending.length} line(s) with ${o.backend}`);
    if (o.backend === "elevenlabs") {
      for (const p of pending) await elevenlabs(p.line.say ?? p.line.text, p.raw);
    } else if (o.backend === "pocket" || o.backend === "coqui") {
      const jobs = path.join(o.cache, "jobs.json");
      fs.writeFileSync(jobs, JSON.stringify({ voice: o.spec.voice?.voice, jobs: pending.map((p) => ({ text: p.line.say ?? p.line.text, out: p.raw })) }));
      execFileSync("python3", [path.join(o.root, "tools/tts.py"), o.backend, jobs], { stdio: "inherit" });
    } else {
      throw new Error(`unknown voice backend "${o.backend}"`);
    }
  }

  for (const line of o.lines) {
    if (!out[line.id] || out[line.id].duration) continue;
    const key = hash([o.backend, voiceName, line.say ?? line.text].join("|"));
    const ext = o.backend === "elevenlabs" ? "mp3" : "wav";
    const raw = path.join(o.cache, `${line.id}-${key}.${ext}`);
    const dst = path.join(o.pub, out[line.id].file);
    const charsFile = raw + ".json";
    const chars = fs.existsSync(charsFile) ? JSON.parse(fs.readFileSync(charsFile, "utf8")) : undefined;
    normalize(raw, dst, !!chars); // keep edges when we have character timing, so it stays valid
    out[line.id].duration = ffprobeDuration(dst);
    if (chars) out[line.id].chars = chars;
  }
  return out;
}

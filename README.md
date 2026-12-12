# Hypertext Shorts

Hypertext as code. Each short is one word traced through Hebrew, Aramaic, Greek and English, built from one spec file with one command:

```
npm run build -- 001-wisdom
```

That reads `episodes/001-wisdom/spec.yaml`, makes the narration, times every cut to the voice, renders a contact sheet of stills, and writes a 1080×1920 MP4 to `out/001-wisdom.mp4`.

## The shorts format

Every short fills the same segments, in this order (`formats/short.yaml`). Lengths come from the narration; the targets are the plan, and the build warns when a segment runs well past its window.

| # | Segment | Window | What happens |
|---|---------|--------|--------------|
| 0 | The Text | 0–8s | Old Testament verse types on word by word with sound pops, the word of the day lights up, then "We've read the text. Now let's jump into the hypertext." and the warp |
| 1 | The Word | 8–16s | The English word and where it comes from |
| 2 | Godly Coffee, Because Hebrews | 16–30s | Hebrew root, with the Aramaic form folded in |
| 3 | It's All Greek to Me | 30–40s | Greek, arriving through the Septuagint |
| 4 | The Everyday | 40–48s | One line for life |
| 5 | The Forge | 48–60s | The word's Hypertext: Towerfall card flies in, with the hook to the game |

A new word is a new folder with a new `spec.yaml`. Nothing else changes.

## Set up (your machine)

You need Node 20+, ffmpeg and Python 3.10+.

```
npm ci
python3 -m pip install pocket-tts numpy scipy
cp .env.example .env      # then fill in what you use; .env is never committed
```

The first Pocket TTS run downloads its weights from Hugging Face. Remotion downloads its own headless Chrome the first time it renders.

### Narration backends

Set `voice.backend` in the spec, or override it once with `--voice <backend>`.

| Backend | What it is | Maker | Notes |
|---------|-----------|-------|-------|
| `elevenlabs` | Your own ElevenLabs voice | ElevenLabs, US | Put `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID` in `.env`. Uses the with-timestamps endpoint, so captions land on exact words |
| `pocket` | Kyutai Pocket TTS, runs locally | Kyutai, France | `voice.voice` is a preset name (`alba`) or a WAV to clone with consent |
| `coqui` | Coqui VITS LJSpeech | Coqui, Germany | Stand-in used for the cloud test render only |
| `file` | Takes you exported by hand | — | Put `episodes/<id>/narration/<line id>.wav` (or `.mp3`) |

Any line that has a file in `narration/` uses it, whatever the backend. So you can export one line from ElevenLabs by hand, drop it in as `narration/he1.mp3`, and rebuild.

Generated takes are cached by text and voice, so a rebuild only regenerates lines whose words changed.

Hebrew and Greek words: each script line has `text` (what the captions show) and an optional `say` (what the voice reads). Put a phonetic spelling in `say` when a voice gets a word wrong.

### Word timing

Best source first: ElevenLabs' character timestamps, then whisper.cpp (ggml, Bulgaria, running OpenAI's Whisper, US) if `WHISPER_CPP_BIN` and `WHISPER_MODEL` are set, then an estimate spread over the line by word length. Lines always cut exactly, because each line is its own clip; the estimate only affects which caption word lights up inside a line.

```
git clone https://github.com/ggml-org/whisper.cpp && cd whisper.cpp
cmake -B build && cmake --build build -j --config Release
bash models/download-ggml-model.sh base.en
# .env: WHISPER_CPP_BIN=/path/whisper.cpp/build/bin/whisper-cli
#       WHISPER_MODEL=/path/whisper.cpp/models/ggml-base.en.bin
```

### Music

With no track, the build makes a quiet placeholder pad (Am F C G, 95 bpm) so timing can be judged. To use a Suno track: make it by hand on your paid plan, save it as `episodes/<id>/music/bed.mp3`, set `music.file: music/bed.mp3` and `music.suno_song_id` in the spec, and rebuild. `music.gain_db` sets the level under the voice.

The approved base sound for the series (keep artist names out of Suno prompts):

- **Style:** instrumental atmospheric synthwave, 95 bpm, minor key, warm analog pads, pulsing arpeggiated bassline, soft gated drums, mellow detuned saw lead, distant choir pad, long cathedral reverb, contemplative but driving, mysterious, gradual swell, restrained, no big drop, no vocals
- **Exclude:** euphoric, anthemic, happy, uplifting pop

The lo-fi psychedelic electronica variant:

- **Style:** instrumental lo-fi psychedelic electronica, krautrock motorik beat, 100 bpm, minor key, hypnotic looping electric piano chords with lopsided odd-meter phrasing, warm sustained synth chords, chopped reversed tape fragments as texture, cold glitchy edits, tape saturation, round steady bassline, hazy pads, nocturnal, contemplative, slow-blooming climax where every earlier motif returns and converges, swelling organ and strings with bowed guitar feedback, harmony opens and resolves, drums stay steady, reverent and weighty, no vocals
- **Exclude:** vocals, choir, voice, drop, arpeggio, euphoric, happy, uplifting pop, EDM

Sound effects (verse pops, the bit-crushed hit on the word of the day, the warp whoosh, the opening stab) are generated by `tools/sfx.py`, so there is nothing to license.

### Card data

The spec holds a snapshot of the word's card. Set `HYPERTEXT_REPO` to a checkout of the Hypertext repo and the build fills any missing card field from `card.path`. The card itself is drawn in code (`src/components/CardFace.tsx`), so every letter is exact.

## Commands

```
npm run build -- 001-wisdom                 # full build: voice, timing, contact sheet, MP4
npm run build -- 001-wisdom --stills        # stop after the contact sheet (fast look)
npm run build -- 001-wisdom --voice elevenlabs
npm run studio -- 001-wisdom                # Remotion Studio, after one build
npm run typecheck
```

The contact sheet (`out/<id>-contact.jpg`) is a grid of stills at fixed beats, for checking lettering, margins and right-to-left Hebrew before a full render.

## Layout

```
formats/short.yaml          segment order, timing, targets
episodes/<id>/spec.yaml     the word: card fields, verse, look, voice, music, script
episodes/<id>/narration/    optional hand-made takes, one file per line id
episodes/<id>/music/        optional music bed
episodes/<id>/.build/       generated (ignored): voice cache, timeline.json, audio
src/                        Remotion: Short composition, scenes, world, card face
scripts/build.ts            the one command
scripts/lib/                voice backends, word timing, rendering
tools/tts.py, tools/sfx.py  local voice models, sound effects and placeholder pad
out/                        rendered MP4s and contact sheets (ignored)
```

## The look

Everything is drawn in code, so it stays the same across the series and no lettering is ever generated: synthwave sun and grid, a star field that stretches into warp streaks on the jump into the hypertext, neon rings behind the language segments, scanlines, grain and a short glitch at each segment change. Per episode, the spec picks a `palette` (dawn, ember, tide, orchid, jade, frost), a `tunnel` (rings or grid only) and a `seed` that fixes the star field.

Fonts are Noto Serif, Noto Serif Hebrew, Space Mono and Orbitron, all under the SIL Open Font License, installed from npm and pinned in `package-lock.json`.

## Repeatable builds

Package versions are locked, fonts are pinned, every random choice comes from the spec's seed, and voice takes are cached by their text. Once you approve a narration take, copy it into `narration/` and commit it; from then on the same commit renders the same video.

## Licensing notes

Remotion is free for individuals and companies of up to 3 people; larger companies need a paid license. Narration from ElevenLabs follows your ElevenLabs plan's terms. The `coqui` stand-in voice is for testing, not for publishing.

## Rendering in a locked-down sandbox

`scripts/setup-cloud.sh` sets up a Linux box that cannot reach Hugging Face or Remotion's browser host. It installs the Coqui stand-in voice, and `HYPERTEXT_SPARTICUZ=1` makes the build use the Chromium build from the `@sparticuz/chromium` npm package. Set `REMOTION_BROWSER` to use any other Chrome.

# Hypertext Shorts

Hypertext as code. Each short is one word traced through Hebrew, Aramaic, Greek and English, built from one spec file with one command:

```
npm run build -- 001-wisdom
```

That reads `episodes/001-wisdom/spec.yaml`, makes the narration, times every cut to the voice, renders a contact sheet of stills, and writes a 1080×1920 MP4 to `out/001-wisdom.mp4`.

**Before writing or changing an episode, read [docs/GUIDE.md](docs/GUIDE.md)**: the series rules (format, script, pacing, picture, sound, how assets are made). The episode skill, [.claude/skills/hypertext-episode/SKILL.md](.claude/skills/hypertext-episode/SKILL.md), is the order of work.

## The shorts format

Every short fills the same segments, in this order (`formats/short.yaml`). Lengths come from the narration; the targets are the plan, and the build warns when a segment runs well past its window.

| # | Segment | Window | What happens |
|---|---------|--------|--------------|
| 0 | The Text | 0–8s | Old Testament verse types on word by word with sound pops, the word of the day lights up, then "We've read the text. Now let's jump into the hypertext." and the warp |
| 1 | The Word | 8–16s | The English word and where it comes from |
| 2 | Hebrew | 16–30s | Hebrew root, with the Aramaic form folded in |
| 3 | Greek | 30–40s | Greek, arriving through the Septuagint |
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
| `take` | One whole take of the script in your ElevenLabs voice, with word timings | ElevenLabs, US | The default for episodes. Make the take with `npm run take` (below). The build shortens long pauses to `voice.take_max_gap` seconds |
| `elevenlabs` | Your own ElevenLabs voice, one clip per line | ElevenLabs, US | Put `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID` in `.env`. Uses the with-timestamps endpoint, so captions land on exact words |
| `pocket` | Kyutai Pocket TTS, runs locally | Kyutai, France | `voice.voice` is a preset name (`alba`) or a WAV to clone with consent |
| `coqui` | Coqui VITS LJSpeech | Coqui, Germany | Stand-in used for the cloud test render only |
| `file` | Takes you exported by hand | — | Put `episodes/<id>/narration/<line id>.wav` (or `.mp3`) |

Any line that has a file in `narration/` uses it, whatever the backend. So you can export one line from ElevenLabs by hand, drop it in as `narration/he1.mp3`, and rebuild.

Generated takes are cached by text and voice, so a rebuild only regenerates lines whose words changed.

Hebrew and Greek words: each script line has `text` (what the captions show) and an optional `say` (what the voice reads). Put a phonetic spelling in `say` when a voice gets a word wrong.

### One take (`voice.backend: take`)

A short reads best as one continuous performance, so the narration is one take of the whole script:

```
npm run take -- 001-wisdom --print     # the script exactly as the voice will read it, with [pause] tags
npm run take -- 001-wisdom             # make the take with ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID from .env
```

That writes `narration/take.mp3` and `narration/take.words.json` (word timings). If the take was made elsewhere (for example in the ElevenLabs app), fetch it with `--audio-url <link> --words-url <link>`, where the words link is a Scribe transcript of the same audio. The build matches the timings to the script lines, so every camera move, word reveal and illustration lands on the spoken word.

`take.mp3` is your voice: it stays out of git (`.gitignore`) until you approve a take. `take.words.json` is committed.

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

Each episode gets one instrumental track from ElevenLabs Music, built from one of the two approved base sounds in [docs/GUIDE.md](docs/GUIDE.md#sound) and varied for the episode. The spec's `music:` section keeps the model, length and full prompt:

```
npm run music -- 001-wisdom --print          # the prompt and model
npm run music -- 001-wisdom --url <link>     # fetch the made track into music.file
npm run music -- 001-wisdom --suno <share link>   # or fetch a track made by hand in Suno
```

A Suno track comes from its share link (`suno.com/song/<id>` or `suno.com/s/<code>`); the song must be shared or public. In a sandbox with a network allowlist, `suno.com` and `cdn1.suno.ai` must be allowed.

`gain_db` sets the level between lines and `duck_db` how far it dips while the narrator speaks. `start: warp` brings the track in with the jump into the hypertext; `pre_roll_db` lays its opening bars quietly under the cold open, fading out across the warp. With no track, the build makes a quiet placeholder pad so timing can be judged.

Sound effects (verse pops, the bit-crushed hit on the word of the day, the warp whoosh, the opening stab) are generated by `tools/sfx.py`, so there is nothing to license.

### Pacing

A line can ask for room around it: `hold_before` and `hold_after` (seconds) add silence at that line boundary in the take, and the camera, type, illustrations and music all follow. Use them on every turn or reveal (see the guide).

### Illustrations

Each episode can hang illustration plates in the world, one per spoken idea (`illustrations:` in the spec). A plate names the line and word it lands on, the line or word that ends it, where it sits (`upper` plates go on the timeline: each rises out of its own mark on a rail at the foot of the frame and hangs below the captions; `backdrop` is large and dimmed behind a scene), a caption, and the prompt it was made from. `art: <plate>` brings an earlier plate back as a callback; it rises from that plate's mark and shares the band, side by side. The shared `style` is added to every prompt so the series stays one look (linocut prints in the palette's colours).

Plates are generated once, outside the build, so a rebuild never spends credits:

```
npm run art -- 001-wisdom --print                       # every full prompt, ready to generate
npm run art -- 001-wisdom --manifest links.json         # fetch the finished images into episodes/<id>/art/
```

`links.json` maps plate ids to image links (`{ "miners": "https://..." }`); the links are signed and short-lived, so keep that file out of the repo. The images in `episodes/<id>/art/` are committed, and the build copies them in. Episode 001's plates were made with flux-2-pro (Black Forest Labs, Germany).

Lettering is never generated: Hebrew, Aramaic and Greek are drawn from font outlines, and diagrams are drawn in code.

### Card data

`npm run card -- <id>` fetches the real card face and card back (`card.face_image`, `card.back_image`) into `episodes/<id>/card/`. Paths that start with `brand/cards/` are the current 5:7 card layout in the private site repo (`HYPERTEXT_SITE_REPO`, or GitHub with `GITHUB_TOKEN`); other paths are older art in the Hypertext repo (`HYPERTEXT_REPO`, or GitHub). `card.wordmark_image` is the older back that the title card's wordmark is cut from. The art is CC BY-NC-SA 4.0 (Hypertext's LICENSE-CONTENT.md), so it is fetched per build and not committed here. Without it the build draws a stand-in.

### Pull quotes

`design.pullquotes` puts a source on screen while the narration leans on it: the original lines with the key word lit, a public-domain English rendering with its key word, and a credit, timed by line ids and words (`from`, `key_at`, `until`).

The spec holds a snapshot of the word's card. Set `HYPERTEXT_REPO` to a checkout of the Hypertext repo and the build fills any missing card field from `card.path`. The card itself is drawn in code (`src/components/CardFace.tsx`), so every letter is exact.

## Commands

```
npm run build -- 001-wisdom                 # full build: voice, timing, contact sheet, MP4
npm run build -- 001-wisdom --stills        # stop after the contact sheet (fast look)
npm run build -- 001-wisdom --frames 7.5,46,97  # full-size stills at those seconds, in out/<id>-frames/
npm run card -- 001-wisdom                  # fetch the real card face and back
npm run build -- 001-wisdom --draft         # fast half-size check render, out/<id>-draft.mp4
npm run build -- 001-wisdom --draft --range 70,95   # only those seconds
npm run progress -- 001-wisdom --watch      # follow a running render: stage, %, frames, time left
npm run build -- 001-wisdom --voice elevenlabs
npm run studio -- 001-wisdom                # Remotion Studio, after one build
npm run typecheck
```

Each episode has a storyboard in `docs/` (shot list, plates with their prompts, key frames). The camera keys and sound cues in `src/short/storyboard.ts` are that storyboard as code.

Every render writes `out/<id>.progress.json` about once a second (or `$HYPERTEXT_PROGRESS_DIR/<id>.progress.json` when that is set; in Claude's cloud workspace, `/mnt/project-files/hypertext/renders/<id>.progress.json`, where the whole project can read it): mode (full or draft, with any range), stage (starting, rendering frames, encoding, muxing audio, done, failed), percent, frames rendered of total, frames per second, elapsed seconds, and a projected finish measured from the frame rate so far. The console prints the same every 5%.

The contact sheet (`out/<id>-contact.jpg`) is a grid of stills at fixed beats, for checking lettering, margins and right-to-left Hebrew before a full render.

## Layout

```
formats/short.yaml          segment order, timing, targets
episodes/<id>/spec.yaml     the word: card fields, verse, look, voice, music, script
episodes/<id>/narration/    optional hand-made takes, one file per line id
episodes/<id>/art/          illustration plates (committed)
episodes/<id>/music/        the episode's music track (committed)
episodes/<id>/.build/       generated (ignored): voice cache, timeline.json, audio
src/short/                  the Short: storyboard (camera, cues), stations, illustration plates
src/engine/                 the 3D camera, stage, sky, floor, drawn glyphs
src/components/             captions, chips, false-friend callout, card face
scripts/build.ts            the one command
scripts/take.ts, art.ts,    make or fetch the narration take; fetch illustration plates;
  music.ts                  fetch the music track
docs/GUIDE.md               the series rules
.claude/skills/             the episode skill (order of work)
scripts/lib/                voice backends, word timing, rendering
tools/tts.py, tools/sfx.py  local voice models, sound effects and placeholder pad
out/                        rendered MP4s and contact sheets (ignored)
```

## The look

One continuous camera move through a 3D synthwave world, keyed to the narration: the camera flies from station to station (the verse, the word, the Hebrew, the Greek, the Everyday, the Tower) and never cuts. Everything but the illustration plates is drawn in code, so it stays the same across the series and no lettering is ever generated: synthwave sun and grid, a star field that stretches into warp streaks on the jump into the hypertext, neon rings behind the language segments, scanlines, grain and a short glitch at each segment change. Per episode, the spec picks a `palette` (dawn, ember, tide, orchid, jade, frost), a `tunnel` (rings or grid only) and a `seed` that fixes the star field.

Fonts are Noto Serif, Noto Serif Hebrew, Space Mono and Orbitron, all under the SIL Open Font License, installed from npm and pinned in `package-lock.json`.

## Repeatable builds

Package versions are locked, fonts are pinned, every random choice comes from the spec's seed, and voice takes are cached by their text. Once you approve a narration take, copy it into `narration/` and commit it; from then on the same commit renders the same video.

## Licensing notes

Remotion is free for individuals and companies of up to 3 people; larger companies need a paid license. Narration from ElevenLabs follows your ElevenLabs plan's terms. The `coqui` stand-in voice is for testing, not for publishing.

## Rendering in a locked-down sandbox

`scripts/setup-cloud.sh` sets up a Linux box that cannot reach Hugging Face or Remotion's browser host. It installs the Coqui stand-in voice, and `HYPERTEXT_SPARTICUZ=1` makes the build use the Chromium build from the `@sparticuz/chromium` npm package. Set `REMOTION_BROWSER` to use any other Chrome.

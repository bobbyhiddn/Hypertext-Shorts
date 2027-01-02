---
name: hypertext-episode
description: Make or revise a Hypertext episode (a Short or a full episode) from its spec, following the series guide. Use when asked to write, storyboard, narrate, score, illustrate or render an episode of Hypertext.
---

# Making a Hypertext episode

Read `docs/GUIDE.md` first. It holds the series rules in the creator's words; this skill is the
order of work. If the two ever differ, the guide wins. Then read `docs/VOICE.md`: every script is
written in the creator's own voice, by its rules.

## 0. Check the model first

"We need to run our video generation through an opus 5.6 led process since it's much better at
videos." Before any storyboard, direction, scene code or frame review, check that this session runs
on Opus 5.6. If it doesn't, stop, say which model it is, and make nothing.

## 1. Script (`episodes/<id>/spec.yaml`, `script:`)

- Fill the segments of the format in order (`formats/short.yaml` for Shorts). The cold open is always one
  Old Testament verse (`ask`) then one New Testament verse (`verse`), each word for word from a
  named public-domain translation (WEB or KJV), never both from one Testament, and never quoted again later (call back to it; 001 wisdom is the one kept exception); the intro line is always "We've read the text.
  Now let's jump into the hypertext."; the Short ends on the Hypertext Towerfall hook,
  and its last line is "Find it in the game, link on our channel."
- Translations: verses read by the AI voice come from a public-domain translation (World English Bible,
  King James Version, or your own from the Hebrew, Aramaic or Greek), never the ESV. Before the take,
  compare every quotation in the script with the ESV, half verses inside a line included.
- For each form (English, Hebrew, Aramaic, Greek): prefix, root and suffix, each with other words
  that share it. Add a `false_friend:` callout only when a look-alike word is relevant to the study; many episodes have none.
- Look for a parallel across languages (Bezalel's skill and Homer's carpenter) and give it its own
  line, with the earlier illustration brought back (`art: <plate>`).
- Length: 2:00 at most, end card included (about 230 spoken words), and easy to follow on one hearing.
  Time it with `--voice placeholder` before any credits are spent, and cut a whole thread if it runs over.
- Pacing check, line by line: every turn or reveal gets `hold_before` / `hold_after`; cut any line
  that only announces what comes next; no transition rushed.
- Voice pass: run the quick check at the end of `docs/VOICE.md` on the whole script before the take.
- Check every verse, reference and outside citation at a source. Put IPA in `say` for Hebrew,
  Aramaic and Greek words.

## 2. Storyboard before any render

Write `docs/storyboard-<id>.md`: the shot list with camera moves, one illustration per spoken idea
with its prompt and the words it lands on, and the music plan. "Not a PowerPoint": continuous
camera through hyperspace, kinetic type, every shot motivated by the words.
Test every shot against the creator's direction: "I want to improve it throughout to be more
synthwave and less PowerPoint plus." If a frame could be a slide (flat type on an empty dark ground,
a framed picture under the words, a boxed quote), redesign it as a place the camera moves through.
Then build the episode's world in `src/short/<word>.tsx` (stations, camera keys, gates, sound
cues, sky) and register it in `src/short/worlds.tsx`; `src/short/chance.tsx` is a full example.
Key every time with `at()` on the script's words as the spec spells them.

## 3. Assets: one generation each, fetched by the pipeline

- Narration: one take of the whole script in the creator's voice clone. `npm run take -- <id> --print`
  gives the text; generate with `eleven_v4` once (`generations_count` 1), transcribe it with
  Scribe for word timings, fetch with `npm run take -- <id> --audio-url ... --words-url ...`.
  The build moves word boundaries onto the take's real silences before it shortens or holds a
  pause, because Scribe can stretch a word over the pause after it. Listen to every section
  break in the draft for a stray syllable or a cut word.
- Illustrations: linocut or engraving style in the episode palette, from a model whose developer
  is in a NATO country (name it in the spec). One take each. Fetch with `npm run art`.
- Music: one track from one of the two approved base sounds in the guide, varied for the episode,
  instrumental, no drop, sized to the episode (at least as long as the music's stretch of the
  video). Prompt, model and length go in `music:`. Fetch with `npm run music -- <id> --url ...`,
  or `--suno <share link>` for a track the creator made by hand in Suno. The creator judges the
  sound: if it doesn't match the approved prompt, ask before making another.
- Mix: music must be clearly audible under the voice. Start around `gain_db: -3`, `duck_db: -6`,
  and listen to the result.
- Card art: always the current card layout (poker size, 5:7). It lives in the private site repo under
  `brand/cards/`, and the spec names it:
  `face_image: brand/cards/<word>-face.png`, `back_image: brand/cards/card-back.png`,
  `wordmark_image: templates/card_back.png` (the older back, used only to cut the title wordmark).
  `npm run card -- <id>` fetches all three (set `HYPERTEXT_SITE_REPO` and `HYPERTEXT_REPO` to
  checkouts, or `GITHUB_TOKEN`) and trims the flat print strip off the back. Never commit card art here.
  No face for the word there yet: ask for it, don't use an old layout. Episodes 001 to 003 were made
  with the old one; if one is rendered again, move its spec to the new layout first.
  Look at the card full size in several frames: nothing stretched, a clean bottom edge above the
  captions, and the large ability text dark and easy to read (the GUIDE has the details).
  The same command fetches the clean aleph-omega mark to `brand/`, and the build cuts the HYPERTEXT
  wordmark out of `wordmark_image`, for the shared title card (`src/short/TitleCard.tsx`), which shows the two marks alone in hyperspace, never the
  card itself. Don't redraw them, and check the title frames (the seconds around
  "now" and "hypertext").
- Quotes: when a line leans on a source, add a `design.pullquotes` entry (original with the key
  word, public-domain English, credit). Verify the text and line numbers at a real edition first.
- Never retry a generation in a loop. Never write a signed link or a key into the repo.

## 4. Check frames, then render

- Before the take exists, `--voice placeholder` times the words at the narrator's usual pace, silent, so
  the whole picture can be built and checked first.
- `npx tsx scripts/frames.ts <id> 30:60:2` (or a list of seconds) puts many frames of the last build on one
  sheet in under a minute. Use it to check a whole section at a time.
- `npm run build -- <id> --frames a,b,c` renders stills. Check: captions clear of the
  illustrations, no label over a letter (look around every Hebrew and Greek letter animation),
  illustrations fully on screen and moving along the rail.
- Reading speed: list every verse, quotation, footnote and callout with the seconds it is on screen,
  and check each against words / 3 + 1 s, at least 2 s (the guide's rule). Fix or cut any that falls short.
- `npm run build -- <id> --draft` renders the whole video at half size with a fast encoder
  (about 2.5 minutes for a two-minute Short in the cloud). Watch it for layout, timing and
  motion before the full render. `--range 70,95` renders only those seconds; it combines with
  `--draft`.
- `npm run build -- <id>` renders the episode to `out/<id>.mp4` (about 10 minutes in the
  cloud). Refresh the storyboard key frames from it.
- A render is never a blind timeline. Every render, full or draft, writes `<id>.progress.json`
  (in the cloud: /mnt/project-files/hypertext/renders/) with mode, stage, percent,
  frames, frames per second, time elapsed and projected finish, about once a second, and prints a
  line every 5%. Read it with `npm run progress -- <id>` (`--watch` to follow it). While a
  render runs, keep the task status updated with its percent and time left.

## 5. Ship

Commit and push (no secrets, no signed links, no unapproved voice takes), and report what
changed, what each generation cost, and anything left to decide.

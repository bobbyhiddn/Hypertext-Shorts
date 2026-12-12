---
name: hypertext-episode
description: Make or revise a Hypertext episode (a Short or a full episode) from its spec, following the series guide. Use when asked to write, storyboard, narrate, score, illustrate or render an episode of Hypertext.
---

# Making a Hypertext episode

Read `docs/GUIDE.md` first. It holds the series rules in the creator's words; this skill is the
order of work. If the two ever differ, the guide wins.

## 1. Script (`episodes/<id>/spec.yaml`, `script:`)

- Fill the segments of the format in order (`formats/short.yaml` for Shorts). The hook quotes the
  verse word for word from a named translation; the intro line is always "We've read the text.
  Now let's jump into the hypertext."; the Short ends on the Hypertext Towerfall hook.
- For each form (English, Hebrew, Aramaic, Greek): prefix, root and suffix, each with other words
  that share it. Add a `false_friend:` callout wherever a look-alike word misleads.
- Look for a parallel across languages (Bezalel's skill and Homer's carpenter) and give it its own
  line, with the earlier illustration brought back (`art: <plate>`).
- Pacing check, line by line: every turn or reveal gets `hold_before` / `hold_after`; cut any line
  that only announces what comes next; no transition rushed.
- Check every verse, reference and outside citation at a source. Put IPA in `say` for Hebrew,
  Aramaic and Greek words.

## 2. Storyboard before any render

Write `docs/storyboard-<id>.md`: the shot list with camera moves, one illustration per spoken idea
with its prompt and the words it lands on, and the music plan. "Not a PowerPoint": continuous
camera through hyperspace, kinetic type, every shot motivated by the words.

## 3. Assets: one generation each, fetched by the pipeline

- Narration: one take of the whole script in the creator's voice clone. `npm run take -- <id> --print`
  gives the text; generate with `eleven_v4` once (`generations_count` 1), transcribe it with
  Scribe for word timings, fetch with `npm run take -- <id> --audio-url ... --words-url ...`.
- Illustrations: linocut or engraving style in the episode palette, from a model whose developer
  is in a NATO country (name it in the spec). One take each. Fetch with `npm run art`.
- Music: one track from one of the two approved base sounds in the guide, varied for the episode,
  instrumental, no drop, sized to the episode. Prompt, model and length go in `music:`. Fetch
  with `npm run music -- <id> --url ...`.
- Never retry a generation in a loop. Never write a signed link or a key into the repo.

## 4. Check frames, then render

- `npm run build -- <id> --frames a,b,c` renders stills. Check: captions clear of the
  illustrations, no label over a letter (look around every Hebrew and Greek letter animation),
  illustrations fully on screen and moving along the rail.
- `npm run build -- <id>` renders the episode to `out/<id>.mp4`. Refresh the storyboard key
  frames from it.

## 5. Ship

Commit and push (no secrets, no signed links, no unapproved voice takes), and report what
changed, what each generation cost, and anything left to decide.

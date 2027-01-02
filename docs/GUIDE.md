# Hypertext: series guide

The rules every episode follows. They come from the show's creator; quoted words are his. The
episode skill (`.claude/skills/hypertext-episode/SKILL.md`) walks through making an episode with
these rules, and wins nowhere over them.

## The show

- Each episode traces one biblical word through Hebrew, Aramaic, Greek and English. The words are
  the cards of the Hypertext Towerfall card game (about 95 words, in the Hypertext repo).
- Fully animated. The look is synthwave and hyperspace, and it "should not read as overly AI".
- Fixed format, varied surface: every episode keeps the same segments in the same order, and
  changes its visuals and music inside that frame, so no two episodes look or sound the same.
- Start with Shorts (vertical, `formats/short.yaml`). A full-length episode or podcast may follow.
- Episode 0, "Behind the Curtain", explains the method: Tyndale, back to the sources, Heiser's
  matrix of ideas, Carson on a text without context, why footnotes matter.

### Segment order

Full episode:
1. Cold open: an Old Testament and a New Testament passage, typed on with audio pops.
2. Intro line, always these words: "We've read the text. Now let's jump into the hypertext." Then the warp.
3. English.
4. Ad Fontes (back to the sources) break.
5. Hebrew, with Aramaic folded in.
6. Greek, arriving through the Septuagint.
7. The Forge (the word's card in Hypertext Towerfall).
8. The Everyday.

Length: "They should be 2 minutes max and highly comprehensible, with beautiful graphics." A Short runs 2:00
at most, end card included. Count it in the script: lines, pauses, title card and the 1.8 s tail (about
230 spoken words). When it runs over, cut a whole thread of the study, not the pauses or the reading time,
so that what stays is easy to follow. Episodes 001 to 004 are longer, from before this rule.

Short: cold open, intro line, English, Hebrew with Aramaic, Greek
via the Septuagint, The Everyday, and it always ends on a hook to Hypertext Towerfall (the card,
what it does, where to find the game). The last line is always "Find it in the game, link on our
channel.", never "link in the description": links in a Short's description can't be tapped. The end
card's chip repeats whatever the voice says there.

Every episode, Short or full, opens on two verses: one Old Testament verse (`verse.ask`, line `ask`)
then one New Testament verse (`verse`, line `verse`), each quoted word for word from a named
public-domain translation (see Translations below). Never two from the same Testament. A verse used in the cold open is not quoted again
later; the script calls back to it ("our opening verse") instead.
Known exception for now: 001 wisdom opens on two Old Testament verses (Job 28:20 and
28:28) and stays that way by the author's choice. Every new episode follows the rule.

## Script

- Voice: every script follows `docs/VOICE.md`, the narration voice drawn from the creator's own
  essays (openings, sentence shapes, how he glosses a word, how he hedges, how he closes).
- Dig into the parts of every form: prefix, root, suffix. Explain each part with other words that
  share it ("explaining 'dom' a bit more through words like kingdom and domain").
- False friends: only when one is relevant to the study. "Every video doesn't need a false friend. Only
  if it is relevant to the study." Most episodes may have none. When one does earn its place ("False
  links are common and we will hit those often"), name it plainly with the shared false-friend callout (`false_friend:` on a line): what it looks like, what it really is.
- Pair parallel ideas across languages and say the point out loud. Example: Bezalel's skill in
  Exodus 31 and the carpenter's sophia in Iliad 15.410–412 both show wisdom starting as a
  craftsman's skill. Bring the earlier illustration back beside the new one when the pair lands.
- Pacing:
  - Leave a pause before and after every turn or reveal. Set it in the spec with `hold_before` and
    `hold_after` (seconds) on the line; the build adds the silence and everything follows it.
  - No rushed transitions between segments.
  - No flat signpost lines that state the obvious ("The Bible means more"). Show the turn instead:
    a question, a contrast, a callback to the opening verse.
- Translations: a verse read by the AI voice comes from a public-domain translation, never the ESV.
  Crossway doesn't allow ESV text in AI voices. Use the World English Bible (shown as WEB) or the King
  James Version, or translate the Hebrew, Aramaic or Greek yourself. This covers every quotation in the
  script, half a verse inside a narrated line included, and on-screen verses too. Compare each one with
  the ESV before the take. Keep the WEB's words exactly as they stand, because a changed text may not
  carry its name. Episodes 001 to 003 were made before this rule.
- Verses: quote the verse itself, word for word, from a named translation, and give the
  reference. Check every reference and quotation at a source before it goes in. Non-biblical
  sources (Homer and the like) get an exact citation too.
- Hebrew, Aramaic and Greek words carry a phonetic `say` (IPA between slashes) so the voice gets them right.

## Picture

- "More synthwave and less PowerPoint plus", throughout: "I want to improve it throughout to be more
  synthwave and less PowerPoint plus." This is the test for every shot from episode 004 on. A shot
  fails it when it could be a slide: flat type centred on an empty dark ground, a framed picture
  sitting under the words, a boxed quote, a title in the corner. Give the shot a place instead:
  neon light, a horizon or walls that move past, type that stands in that place as a solid object,
  and an illustration that belongs to the scene. The rules below still hold.
- The neon renderer (`src/neon`, first used in 004) draws an episode as one real 3D place in WebGL: sea,
  sun, trench, letters with depth and reflections, glow. An episode opts in with a film of its own in
  `src/short/<word>.tsx`, listed under `NEON` in `src/short/Short.tsx`; `deep.tsx` is the example.
  In these episodes an illustration is light inside the scene, with no frame around it; the timeline is an
  upright line at the left with a lamp per illustration; section titles are signs in the scene.
- YouTube lays its own title and buttons over the bottom of a Short (roughly the last 290 to 380 pixels)
  and a button column at the lower right. Neon episodes keep letters and illustrations above y 1250 and
  captions between 1300 and 1500. The renderer enforces it: `shelf` fades pictures and letters out at the caption
  area's edge, and `caption` calms the water's reflections behind the words while one is showing. Move things in
  and out from above or behind, never up through the caption.
- Illustrations in a neon episode are prompted "on solid near-black indigo ... fading into plain dark on every
  side"; the renderer takes the paper colour out so only the lit lines show, and rounds off the edges. Use
  `focus: [left, top, right, bottom]` on a plate to show the part that matters, large.
- Line the music's biggest moment up with the picture's: find it in the track, then set `music.start` so it lands
  on the word (004: the track goes silent, then returns as the camera breaks the surface).
- "Not a PowerPoint": every episode is storyboarded shot by shot before anything renders
  (`docs/storyboard-<id>.md` with key frames), with a continuous camera through hyperspace and
  kinetic type.
- Illustrations: one per spoken idea, in a linocut or engraving style tinted to the palette,
  timed to the words that introduce it, and laid along a timeline: a rail at the foot of the
  frame with a mark per illustration, each one rising out of its own mark, so they read as a sequence.
- Every illustration stays up long enough to see: at least 3.5 s from rise to sink (the build
  holds a shorter one longer, up to the next plate). `until: <its own line>` means through that
  line; `until: <a later line>` means until that line starts.
- Reading speed: "We need average reading speed on all of our videos." On-screen text that matters
  (a verse, a quotation, a footnote, a callout) stays up, readable, for at least its word count
  divided by 3, plus 1 second, and never under 2 seconds, counted from when it appears.
  A 16-word verse needs 6.3 s. Make room by starting it earlier, letting it ride with the camera, or
  adding a hold; if there's no room for it, cut it. Captions follow the voice and aren't counted.
- Captions never cover an illustration, and neither does on-screen text: a verse, a label or a
  quote ends above the plate band (y 1450). No label ever covers a letter or another label. Check the
  frames around every Hebrew and Greek letter animation before a full render.
- When the script leans on a source, pull the quote up on screen while it is spoken: the original
  language first with the key word lit, then a public-domain English rendering, credited
  (`design.pullquotes` in the spec). Homer's carpenter, Iliad 15.410–412, is the model.
- The Forge shows the real Hypertext Towerfall card and the real card backs (`npm run card`), never a
  drawn stand-in, and always in the **current card layout**: poker size, 5:7, with the ability as the
  large text in the middle. The art lives in the private site repo under `brand/cards/`
  (`<word>-face.png` and `card-back.png`) and never goes into this public one. If the word's card isn't
  there yet, ask for it before the card scene is built; don't fall back to an older layout.
  - A card keeps the shape of its own picture. Don't stretch it, crop its art, or show it much larger
    than its real size (750 x 1050).
  - The print file of the back has a flat near-black strip on its edges that reads as a mistake on
    screen. `npm run card` trims that strip and nothing else.
  - The bottom edge stays solid and clear of the caption shelf (canvas y 1250). The neon renderer used
    to dissolve cards into the shelf, which left the edge speckled.
  - The face is bright: keep its light low enough (about `amt: 0.78` in the neon renderer) that the glow
    doesn't turn the ability text grey. Check it at full size.
- The title card ("now let's jump into the hypertext") is the same in every episode, and it shows
  no card: the emblem lights up cyan in hyperspace on "now", the gold HYPERTEXT wordmark lifts up
  out of it with a glitch on "hypertext" and lands above it, and at the warp the wordmark parts
  like doors and the camera dives through the emblem (`src/short/TitleCard.tsx`). The wordmark is
  cut at build time from the card back it was approved from (`card.wordmark_image`, kept apart from
  the back the card scene shows, so a new card layout never changes the title), and the emblem is the clean mark that
  `npm run card` fetches from the private site repo to `brand/hypertext-mark.png` (an emblem cut from
  the card back comes out ragged). Neither is ever redrawn or committed. `formats/short.yaml`
  `timing.title_hold` sets how long the title holds before the warp (1.4 s).
- Section titles on screen are plain names: the language sections are titled "Hebrew" and
  "Greek".

## Sound

- Narration: the creator's own ElevenLabs voice clone, one continuous take of the whole script
  (`npm run take`). The voice ID and key come from env vars, never the repo.
- To change a line after the take, record only that line, splice it in at the take's silences and set
  `hold_before` and `hold_after` so the lines after it keep their times. Then only the changed stretch
  needs a new render (004: three lines, `--range` for three stretches).
- Music: instrumental, no vocals, no choir. Two approved base sounds; build each episode's track from one of them:
  1. Atmospheric synthwave, 95 bpm: "instrumental atmospheric synthwave, 95 bpm, minor key, warm
     analog pads, pulsing arpeggiated bassline, soft gated drums, mellow detuned saw lead, distant
     choir pad, long cathedral reverb, contemplative but driving, mysterious, gradual swell,
     restrained, no big drop, no vocals". Exclude "euphoric, anthemic, happy, uplifting pop".
     (A 118 bpm bright version was "too hopecore"; a 72 bpm drone was too meditative.)
  2. Lo-fi psychedelic electronica, krautrock motorik, 100 bpm (episode 001 uses this one):
     looping electric piano with lopsided odd-meter phrasing, warm sustained synth chords, chopped
     reversed tape, cold glitchy edits, tape saturation, round steady bassline, hazy pads,
     nocturnal and contemplative, and a slow-blooming climax where every earlier motif returns
     and converges (organ, strings, bowed guitar feedback), harmony opening and resolving, drums
     steady. Exclude "vocals, choir, voice, drop, arpeggio, euphoric, happy, uplifting pop, EDM".
- Never a drop. Never name an artist in a music prompt (Suno refuses them; describe the sound).
- Mix: music ducks under the narration (`gain_db`, `duck_db` in the spec) but stays clearly
  audible; the first track at -9 dB with a further -8 dB duck was too quiet to hear.
- ElevenLabs Music is approved for the series: the wisdom track, made from the second base sound
  with the prompt kept in `episodes/001-wisdom/spec.yaml`, was approved by the creator ("I like how it builds").
- The music runs under the whole video: a quiet bed of its opening bars under the cold open
  (`pre_roll_db`), the track proper from the warp.
- The music must reach the end card. When a track ends early, lengthen it from itself, without a
  new generation: `music.repeat: { from, to }` plays whole bars (from..to, seconds) twice, with
  short crossfades, so the beat carries on and the track's own ending lands at the end.
- Music can also be made in Suno by hand and fetched from its share link (`npm run music -- <id> --suno <link>`).
- No licensing problems: every track is generated for the show, and its prompt and model are kept in the spec.

## Making things

- Opus 5.6 leads the video work: "We need to run our video generation through an opus 5.6 led
  process since it's much better at videos." Storyboard, direction, scene code and frame review are
  done in a session running on Opus 5.6. Check the session's model before starting; if it is
  another model, stop and say so, and make nothing.
- Rendering is never a blind timeline: every render reports its stage, percent and projected
  finish to a progress file, and anyone can check it with `npm run progress -- <id>`.
- Check layout with a fast draft render (`--draft`, or `--range` for a stretch) before spending a
  full render.
- Each episode has its own world: `src/short/<word>.tsx` (stations, camera, gates, sound cues, sky),
  registered in `src/short/worlds.tsx`. The cold open, title card, plates, captions and end card are
  shared. Every time in a world comes from `at()` on the script's words as the spec spells them
  (pega, miqreh), never on raw take times. The camera lifts over the words between stations so it
  never flies through text. Words drawn letter by letter go in `design.drawn`.

- Models: only from developers based in NATO countries. Check who made a model before using it
  and name the model and its developer in the spec (for example flux-2-pro, Black Forest Labs,
  Germany; ElevenLabs Music and voice, ElevenLabs).
- One generation per asset. No retry loops: judge the take you have, and only make another on purpose.
- Fully autonomous: every asset is fetched by the pipeline (`npm run take`, `art`, `music`), with
  no manual download steps.
- The series is code: one spec file per episode builds, close to deterministically, into an
  uploadable video with `npm run build -- <id>`.
- No secrets in this public repo. Keys live in `.env` on your machine or in repository secrets.
  Signed download links are used once and never committed.

# Storyboard · 001 Wisdom (chokmah · sophia)

One continuous camera move through a synthwave world, 1080×1920 at 30 fps, **124.3 s**, narrated in one take by Micah's ElevenLabs voice clone, scored with one ElevenLabs Music track. Every time below comes from the build: line times are the narrator's word timings (ElevenLabs Scribe), so the camera, the type and the illustrations land on the words. The series rules are in [GUIDE.md](GUIDE.md).

Rebuild it with `npm run build -- 001-wisdom` (see the README). The pieces live here:

| What | Where |
|---|---|
| Script, holds, verse, card, illustration and music prompts | `episodes/001-wisdom/spec.yaml` |
| Camera keys and sound cues (this storyboard, as code) | `src/short/storyboard.ts` |
| Stations along the path | `src/short/Stations.tsx` |
| Illustrations and their timeline rail | `src/short/Illustrations.tsx`, art in `episodes/001-wisdom/art/` |
| Key frames | `docs/storyboard-001-wisdom/` |

Translations on screen: **NKJV** for Job 28, **NIV** for Colossians 2:3 and 1 Kings 3. Homer: *Iliad* 15.410–412 (the simile of the chalk line in the hands of a skilled carpenter, σοφίης, by Athena's prompting), the first known use of sophia. It is pulled up on screen in Greek with σοφίης lit, and in A. T. Murray's 1924 English ("well skilled in all manner of craft").

## Look

- **World:** synthwave hyperspace, dawn palette: indigo sky, magenta and cyan grid floor, gold accents, a sun that rises on the intro and again at dawn for the Everyday.
- **Type:** Noto Serif for spoken words (lit as they are said), Orbitron for display words, Space Mono for labels and references. Hebrew, Aramaic and Greek are drawn from Noto outlines, stroke by stroke, never typed. No label sits over a letter.
- **Captions:** anchored above the picture band; they grow upward and never reach the illustrations.
- **Illustrations on a timeline:** a rail runs along the foot of the frame with a mark for each illustration, placed by when it comes in the episode, and a playhead. Each plate rises out of its own mark, is pulled like a print (a light bar rolls down it), hangs above the mark, then sinks back and the mark stays lit. So the plates move left to right through the video. A callback (Bezalel at the carpenter) rises again from its first mark and shares the band, side by side.
- **Camera:** never cuts. Pushes, drifts, cranes and dives; holds on the turn and on the pairing.

## Shot list

| # | Time | Narration | On screen | Camera | Sound | Plate |
|---|---|---|---|---|---|---|
| 1 | 0.4–4.6 | "From where then does wisdom come? And where is the place of understanding?" | Job 28:20 typed into the void, words lit as spoken, *wisdom* flares gold | Slow push from far left, roll settling | Sting; pops on *where*, *wisdom*, *understanding* | **miners** (backdrop, dimmed) |
| 2 | 5.3–9.3 | "Behold, the fear of the Lord, that is wisdom." | Job 28:28 lands under the question, *wisdom* crushes in | Settle on *wisdom* | Pops on *behold*, *fear*, *Lord*; crush on *wisdom* | **measure** |
| 3 | 9.9–12.9 | "We've read the text. Now let's jump into the hypertext." | Sun rises over the grid; HYPERTEXT title with chromatic glitch | Crane up with the sun | The music's opening bars play quietly under the cold open |  |
| 4 | 12.9–13.5 |  | Warp through ring gates | Dive, roll, white flash | Whoosh; **music comes in** |  |
| 5 | 13.6–16.9 | "Wisdom is Old English: wise, plus dom." | WISDOM splits into WIS + DOM with *wīs* / *dōm* labels | Drift left on *wise*, right on *dom* | Pop, pop |  |
| 6 | 17.5–24.5 | "Dom also ends kingdom and freedom. It meant judgment, or a state, and it gave us doom and deem." | The -dom family orbits in depth, DOM lit in each | Pull back to see the family | Pops on each word | **kingdom**, then **verdict** at *judgment* |
| 7 | 25.2–30.6 | "Domain looks related, but it's a false friend. It goes back to Latin dominus, lord." | False-friend callout: DOMAIN with DOM struck, broken link, "really from Latin dominus, lord" | Push in low on DOMAIN | Crush on *false* | **lord** at *Latin* |
| 8 | 31.1–34.4 | "So in English, wisdom is the state of being wise." | The whole word again | Back to the word |  |  |
| 9 | 35.8–40.2 | "But Job wasn't asking how wise to be. He asked where wisdom comes from." (0.7 s held before, 1.0 s after) | The word holds, then a swarm of small words (facts, trivia, IQ) at *where* | Hold, ease back on *Job*, dive through the swarm on *where* | Whoosh on *where* |  |
| 10 | 41.9–50.4 | "In Hebrew, it's chokmah. Hebrew builds words on three-letter roots, and this one is chet, kaf, mem: to be wise." | חָכְמָה draws itself and rises; ח כ מ step out and are named; ROOT Ḥ-K-M · “be wise” sits between them and the word | Settle, then drop to the root letters | Pop on each root letter |  |
| 11 | 50.8–56.8 | "A chakham is a wise person. Add the feminine ending, and chokmah is wisdom itself." | חָכָם above חָכְמָה, ending highlighted | Side by side, ease in |  | **elder** |
| 12 | 56.9–63.1 | "And before it's insight, it's skill. God filled Bezalel with wisdom to build the tabernacle." | SKILL, then the tabernacle plan drawn on the floor to scale (100×50 cubits), EXODUS 31:3 | Crane high and look down on the plan | Whoosh on *skill* | **bezalel** |
| 13 | 63.3–68.9 | "In Daniel's Aramaic it's chokmeta, and it's a gift. God gives wisdom to the wise." | חָכְמְתָא with the Aramaic ending labelled; a beam of light at *gift* | Back down to the word, tilt up into the light |  | **daniel** |
| 14 | 69.6–74.2 | "When the Septuagint carried Job into Greek, chokmah became sophia." | Hebrew and LXX tablets of Job 28:28, light runs between them; σοφία draws | Pull out to the Hebrew page, travel the bridge | Whoosh | **scribes** |
| 15 | 74.3–84.4 | "That's the soph in philosophy, the love of wisdom. And in its oldest use, in Homer, sophia is a carpenter's skill, the same kind of wisdom God gave Bezalel." | PHILO·SOPHY; a chalk line snaps on a beam, "sophia = a carpenter's skill"; at *Homer* the quote panel rises (Iliad 15.410–412, Greek with σοφίης lit, Murray's English with *craft* lit) | Down to the philosophy split, across to the craft |  | **shipwright** at *Homer*; **Bezalel comes back** at *Bezalel*, rising from his own mark on the rail |
| 16 | 85.6–90.0 | "In Hebrew and in Greek alike, wisdom starts in a craftsman's hands." (0.5 s held before, 0.8 s after) | Bezalel and the carpenter side by side under the chalk line; the Homer quote stays up | Pull back and hold |  | both plates |
| 17 | 91.5–98.5 | "Job asked where wisdom is hidden. Paul answers: in Christ are hidden all the treasures of wisdom and knowledge." | A hexagon vault; doors open at *Christ*; Colossians 2:3 in Greek and English | Into the vault | Whoosh on *Paul* | **treasure** |
| 18 | 99.2–107.4 | "When God told young Solomon to ask for anything, he asked for a listening heart. God gave him a wise one: lev chakham." | Dawn. A crown, then a heart drawing and filling; לֵב שֹׁמֵעַ (asked) and לֵב חָכָם (given) | Out onto the floor at dawn, settle on the heart | Whoosh; the music's climax builds here | **gibeon** |
| 19 | 107.5–113.8 | "So wisdom isn't knowing more. It's the skill of living well, and it starts with the fear of the Lord." | KNOWING MORE struck; THE SKILL OF LIVING WELL; seven pillars rise and take a lintel | Past the heart to the pillars |  | **house** at *living* |
| 20 | 114.5–120.3 | "Wisdom is a card in Hypertext: Towerfall. Look at the top five cards of the Tower, keep two." | Tower of the real Towerfall card backs; the real Wisdom card (003) spins in; five backs fan, two kept | Fly to the Tower | Whoosh |  |
| 21 | 120.5–124.3 | "Find it in the game, link in the description." | End card: HYPERTEXT / TOWERFALL / LINK IN THE DESCRIPTION | Slow push on the Tower | Music fades |  |

Each segment change also gets a soft pop, and a chip with the reference (EXODUS 31:3, DANIEL 2:21, JOB 28:28 LXX, ILIAD 15.410–412, 1 KINGS 3:9–12) sits at the top of the frame while its line plays.

## Pacing

Two moments get held room (`hold_before`, `hold_after` in the spec): the turn from English to Hebrew ("But Job wasn't asking how wise to be. He asked where wisdom comes from.") and the pairing of Bezalel with Homer's carpenter ("In Hebrew and in Greek alike, wisdom starts in a craftsman's hands."). The old signpost line "The Bible means more" is gone.

## Illustration plates

Model: **flux-2-pro** by **Black Forest Labs (Germany)**, generated through the ElevenLabs connector, one take each. Fetched with `npm run art -- 001-wisdom --manifest <links.json>`; `--print` shows every full prompt.

Shared style, added to every prompt:

> Hand-carved linocut relief print, bold gouged lines and fine cross-hatching, deep indigo paper hex #120630, lines printed in magenta hex #ff3fd0 and gold hex #ffcf5c with a few cyan hex #62f2ff highlights, no text.

| Plate | Shown | Lands on | Place | Caption | Prompt |
|---|---|---|---|---|---|
| miners | 0.2–5.2s | ask | backdrop | Job 28:1-11 · miners search the dark | Ancient miners with oil lamps cutting a deep shaft into a mountain, hanging on ropes far from people, searching the dark for silver and sapphires. |
| measure | 5.1–11.0s | verse @ “behold” | upper | Job 28:25-27 · weight for the wind | Two vast hands among storm clouds holding a balance scale that weighs the wind, while waters are measured out in a great bowl and lightning marks a path below. |
| kingdom | 18.5–20.6s | en2 @ “kingdom” | upper | king·dom · a king's realm | A medieval king seated on his throne on a hilltop, his whole walled realm spread out below him with towns, fields and rivers, banners flying. |
| verdict | 20.5–25.1s | en2 @ “judgment” | upper | dōm · a judgment, a doom | An old Anglo-Saxon judge in a timber hall raising his hand to pronounce a verdict, a crowd of villagers waiting before him, a single lamp lighting his face. |
| lord | 28.3–31.0s | en3 @ “latin” | upper | dominus · lord of the house | A Roman lord in a toga standing in the open doorway of his villa, master of the house, columns and an atrium with a pool behind him, servants waiting. |
| elder | 50.7–53.1s | he2 @ “chakham” | upper | chakham · a wise person | A wise old elder in robes seated at the stone gate of an ancient Israelite city, teaching young listeners gathered around him, a scroll on his knee. |
| bezalel | 60.0–63.2s | he3 @ “bezalel” | upper | Exodus 31:1-5 · Bezalel | Bezalel, an ancient Hebrew master craftsman in robes, hammering a golden seven-branched lampstand at his workbench, chisels and gold leaf around him, the tabernacle tent rising in the desert behind. |
| daniel | 63.3–69.6s | he4 @ “daniel” | upper | Daniel 2:19-23 | Daniel kneeling in prayer at an open window in Babylon at night, hands raised in thanks, a beam of light falling on him from the sky, ziggurat towers outside. |
| scribes | 69.8–73.1s | gr1 @ “septuagint” | upper | The Septuagint · Alexandria | Scribes in ancient Alexandria copying a Hebrew scroll into Greek at long wooden tables, oil lamps and stacks of scrolls, the Pharos lighthouse seen through an arched window. |
| shipwright | 79.1–91.5s | gr2 @ “homer” | upper | Iliad 15.410–412 · the carpenter | An ancient Greek shipwright on a beach snapping a taut chalk line along a long ship's timber to cut it straight, hulls of war galleys on the sand behind him. |
| bezalel-again | 83.7–91.5s | gr2 @ “bezalel” | upper | Exodus 31:3 · Bezalel | (reuses **bezalel**) |
| treasure | 91.4–93.9s | gr3 @ “job” | upper | Job 28:21 · hidden | A hidden treasure chest opening deep inside a dark cave, golden light pouring out over coins, jewels and old scrolls, the light reaching the cave walls. |
| gibeon | 100.0–104.4s | ev1 @ “solomon” | upper | 1 Kings 3:5 · Gibeon | Young King Solomon asleep on a mat beside a stone altar at Gibeon under a vast starry night sky, a crown set beside him, a ray of light coming down to him in a dream. |
| house | 110.7–112.8s | ev2 @ “living” | upper | Proverbs 9:1 · seven pillars | A house built on seven carved stone pillars standing open at dawn, a long table inside set with bread and wine, the doors thrown wide to the road. |

Code-drawn instead of generated: every Hebrew, Aramaic and Greek word, the root letters, the tabernacle plan, the chalk line, the vault and the heart. The cards are the real Hypertext Towerfall art, fetched from the Hypertext repo (`npm run card`). Letters and diagrams need to be exact, and drawing them keeps them crisp at any size.

## Key frames

| | | | |
|---|---|---|---|
| ![cold open](storyboard-001-wisdom/k01.jpg) | ![-dom family](storyboard-001-wisdom/k02.jpg) | ![false friend](storyboard-001-wisdom/k03.jpg) | ![the turn](storyboard-001-wisdom/k04.jpg) |
| ![root letters](storyboard-001-wisdom/k05.jpg) | ![Bezalel](storyboard-001-wisdom/k06.jpg) | ![σοφία](storyboard-001-wisdom/k07.jpg) | ![the pairing](storyboard-001-wisdom/k08.jpg) |
| ![hidden](storyboard-001-wisdom/k09.jpg) | ![Solomon](storyboard-001-wisdom/k10.jpg) | ![living well](storyboard-001-wisdom/k11.jpg) | ![the card](storyboard-001-wisdom/k12.jpg) |

Times: 3 s cold open, 20 s -dom family, 28.8 s false friend, 38.5 s the turn, 50.2 s root letters, 61.5 s Bezalel, 73 s σοφία, 87.5 s the pairing, 95 s hidden, 103 s Solomon, 111 s living well, 118 s the card.

## Micah's notes: used here, and left for a longer episode

Used: Job 28:20 and 28:28 as the cold open, with Job 28:1-11 and 28:21-27 as plates; Job's question coming back as the turn into Hebrew; Colossians 2:3 as the answer to Job's "hidden"; Solomon at Gibeon (1 Kings 3:5-12), with the Hebrew of what he asked for and what he was given.

Left for a longer episode: Proverbs 1:7 ("the beginning of knowledge"), Proverbs 9:10, Colossians 2:2, 1 Corinthians 1:24, the full 1 Kings 3 story, and the reflection on repentance and temptation. "Sophomore" was left out: the "wise fool" origin is a folk etymology.

## Music

One track, **eleven_music_v2_5 (ElevenLabs)**, 112 s, instrumental, made once (flow `pvY9OKUF0YlYlj3egnk2`), from the approved lo-fi psychedelic / krautrock motorik sound. Its opening bars sit quietly under the cold open (-14 dB), and the track proper starts at the warp, so its slow-bloom climax lands on the Everyday. Level -3 dB between lines, ducked a further 6 dB while the narrator speaks. Approved by Micah ("I like how it builds"). Prompt:

> Instrumental lo-fi psychedelic electronica with a krautrock motorik beat at 100 bpm in a minor key: hypnotic looping electric piano chords with lopsided odd-meter phrasing, warm sustained synth chords, chopped reversed tape fragments, cold glitchy edits, tape saturation, a round steady bassline and hazy pads, nocturnal and contemplative, no vocals, no choir, no arpeggios. It starts sparse and restrained, builds steadily as layers enter, and from about 85 seconds blooms slowly into a reverent, weighty climax where every earlier motif returns and converges with swelling organ, strings and bowed guitar feedback, the harmony opening and resolving while the drums stay steady, never a drop, never euphoric or EDM. It settles into a quiet resolved ending in the last ten seconds.

# Storyboard · 001 Wisdom (chokmah · sophia)

The short is one continuous camera move through a synthwave world, 1080×1920 at 30 fps, **109.7 s**, narrated in one take by Micah's ElevenLabs voice clone. Every number below comes from the build: line times are the narrator's word timings (ElevenLabs Scribe), so the camera, the type and the illustrations land on the words.

Rebuild it with `npm run build -- 001-wisdom` (see the README). The pieces live here:

| What | Where |
|---|---|
| Script, verse, card, illustration prompts | `episodes/001-wisdom/spec.yaml` |
| Camera keys and sound cues (this storyboard, as code) | `src/short/storyboard.ts` |
| Stations along the path | `src/short/Stations.tsx` |
| Illustration plates | `src/short/Illustrations.tsx`, art in `episodes/001-wisdom/art/` |
| Key frames | `docs/storyboard-001-wisdom/` |

Translations on screen: **NKJV** for Job 28, **NIV** for Colossians 2:3 and 1 Kings 3.

## Look

- **World:** synthwave hyperspace, dawn palette: indigo sky, magenta and cyan grid floor, gold accents, a sun that rises on the intro and again at dawn for the Everyday.
- **Type:** Noto Serif for spoken verse (words light up as they are said), Orbitron for display words, Space Mono for labels and references. Hebrew, Aramaic and Greek are drawn from Noto outlines, stroke by stroke, never typed.
- **Illustrations:** linocut relief prints, one per spoken idea, pulled down like a print off the press (a light bar rolls down the plate), hung in the lower band of the frame under the stations and captions. Captions on each plate name the source.
- **Camera:** never cuts. Pushes, drifts, cranes and dives; rolls only on the warp and arrivals.

## Shot list

| # | Time | Narration | On screen | Camera | Sound | Plate |
|---|---|---|---|---|---|---|
| 1 | 0.0–5.1 | "From where then does wisdom come? And where is the place of understanding?" | Job 28:20 typed into the void, words lit as spoken, "wisdom" flares gold | Slow push from far left, slight roll settling | Sting; pops on *where*, *wisdom*, *understanding* | **miners** (backdrop, dimmed) |
| 2 | 5.2–9.0 | "Behold, the fear of the Lord, that is wisdom." | Job 28:28 lands under the question, *wisdom* crushes in | Settle on *wisdom* | Pops on *behold*, *fear*, *Lord*; crush on *wisdom* | **measure** |
| 3 | 9.7–12.7 | "We've read the text. Now let's jump into the hypertext." | Sun rises over the grid; HYPERTEXT title with chromatic glitch | Crane up with the sun | | |
| 4 | 12.7–13.3 | | Warp through ring gates | Dive, 28° roll, white flash | Whoosh | |
| 5 | 13.4–16.8 | "Wisdom is Old English: wise, plus dom." | WISDOM splits into WIS + DOM with *wīs* / *dōm* labels | Drift left on *wise*, right on *dom* | Pop, pop | |
| 6 | 17.5–24.3 | "Dom also ends kingdom and freedom. It meant judgment, or a state, and it gave us doom and deem." | The -dom family orbits in depth, DOM lit in each | Pull back to see the family | Pops on each word | **kingdom**, then **verdict** at *judgment* |
| 7 | 25.0–30.9 | "Domain looks related, but it's a false friend. It goes back to Latin dominus, lord." | False-friend callout: DOMAIN with DOM struck, broken link, "really from Latin dominus, lord" | Push in low on DOMAIN | Crush on *false* | **lord** at *Latin* |
| 8 | 31.5–35.5 | "So wisdom is the state of being wise. The Bible means more." | Whole word, then a swarm of small words | Back to the word, then fly past it | Whoosh on *Bible* | |
| 9 | 36.2–44.6 | "In Hebrew, it's chokmah. Hebrew builds words on three-letter roots, and this one is chet, kaf, mem: to be wise." | חָכְמָה draws itself; ח כ מ step out as the root, gloss "to be wise" | Settle, then drop to the root letters | Pop on each root letter | |
| 10 | 45.0–51.1 | "A chakham is a wise person. Add the feminine ending, and chokmah is wisdom itself." | חָכָם above חָכְמָה, ending highlighted | Side by side, ease in | | **elder** |
| 11 | 51.5–57.0 | "And before it's insight, it's skill. God filled Bezalel with wisdom to build the tabernacle." | SKILL, then the tabernacle plan drawn on the floor to scale (100×50 cubits), EXODUS 31:3 · BEZALEL | Crane high and look down on the plan | Whoosh on *skill* | **bezalel** |
| 12 | 57.7–63.5 | "In Daniel's Aramaic it's chokmeta, and it's a gift. God gives wisdom to the wise." | חָכְמְתָא with the Aramaic ending labelled; a beam of light at *gift* | Back down to the word, tilt up into the light | | **daniel** |
| 13 | 64.2–68.8 | "When the Septuagint carried Job into Greek, chokmah became sophia." | Hebrew and LXX tablets of Job 28:28, key word glowing, light runs between them; σοφία draws | Pull out to the Hebrew page, travel the bridge | Whoosh | **scribes** |
| 14 | 69.2–76.7 | "That's the soph in philosophy, the love of wisdom. And in its oldest use, in Homer, sophia is a carpenter's skill." | PHILO·SOPHY; a chalk line snaps on a beam, "sophia = a carpenter's skill", ILIAD 15.412 | Down to the philosophy split, across to the craft | | **shipwright** at *Homer* |
| 15 | 77.4–84.0 | "Job asked where wisdom is hidden. Paul answers: in Christ are hidden all the treasures of wisdom and knowledge." | A hexagon vault; doors open at *Christ*; Colossians 2:3 in Greek and English | Into the vault | Whoosh on *Paul* | **treasure** |
| 16 | 84.7–92.2 | "When God told young Solomon to ask for anything, he asked for a listening heart. God gave him a wise one: lev chakham." | Dawn. A crown, then a heart drawing and filling; לֵב שֹׁמֵעַ (asked) and לֵב חָכָם (given) | Out onto the floor at dawn, settle on the heart | Whoosh | **gibeon** |
| 17 | 92.9–99.0 | "So wisdom isn't knowing more. It's the skill of living well, and it starts with the fear of the Lord." | KNOWING MORE struck; THE SKILL OF LIVING WELL; seven pillars rise and take a lintel | Past the heart to the pillars | | **house** at *living* |
| 18 | 99.7–105.0 | "Wisdom is a card in Hypertext: Towerfall. Look at the top five cards of the Tower, keep two." | Tower of card backs; the Wisdom card spins in; five backs fan, two kept | Fly to the Tower | Whoosh | |
| 19 | 105.7–109.7 | "Find it in the game, link in the description." | End card: HYPERTEXT / TOWERFALL / LINK IN THE DESCRIPTION | Slow push on the Tower | Music fades | |

Each segment change also gets a soft pop, and a chip with the reference (EXODUS 31:3, DANIEL 2:21, JOB 28:28 LXX, ILIAD 15.412, 1 KINGS 3:9-12) sits at the top of the frame while its line plays.

## Illustration plates

Model: **flux-2-pro** by **Black Forest Labs (Germany)**, generated through the ElevenLabs connector, one take each, 1920×1072. Fetched into the repo with `npm run art -- 001-wisdom --manifest <links.json>`; `npm run art -- 001-wisdom --print` prints every full prompt.

Shared style, added to every prompt:

> instrumental atmospheric synthwave, 95 bpm, minor key, warm analog pads, pulsing arpeggiated bassline, soft gated drums, mellow detuned saw lead, distant choir pad, long cathedral reverb, contemplative but driving, mysterious, gradual swell, restrained, no big drop, no vocals suno_exclude: "euphoric, anthemic, happy, uplifting pop" suno_song_id: null # Illustrations: one plate per spoken idea, shown as the camera passes. `npm run art -- <id> --print` # lists the full prompts; `--manifest links.json` fetches the made images into art/<plate>.jpg. # Each plate: line + from (the word it lands on), until ("line" or "line:word"), place # (upper | backdrop | left | right), caption (what it shows, with its reference). # Model rule for this series: the developer must be from a NATO country. illustrations: model: flux-2-pro # Black Forest Labs, Germany; made through the ElevenLabs connector, 1 take each

| Plate | Shown | Lands on | Place | Caption | Prompt |
|---|---|---|---|---|---|
| miners | 0.2–5.1s | ask | backdrop | Job 28:1-11 · miners search the dark | Ancient miners with oil lamps cutting a deep shaft into a mountain, hanging on ropes far from people, searching the dark for silver and sapphires. |
| measure | 5.0–10.8s | verse @ “behold” | upper | Job 28:25-27 · weight for the wind | Two vast hands among storm clouds holding a balance scale that weighs the wind, while waters are measured out in a great bowl and lightning marks a path below. |
| kingdom | 18.5–20.8s | en2 @ “kingdom” | upper | king·dom · a king's realm | A medieval king seated on his throne on a hilltop, his whole walled realm spread out below him with towns, fields and rivers, banners flying. |
| verdict | 20.6–25.0s | en2 @ “judgment” | upper | dōm · a judgment, a doom | An old Anglo-Saxon judge in a timber hall raising his hand to pronounce a verdict, a crowd of villagers waiting before him, a single lamp lighting his face. |
| lord | 28.6–31.5s | en3 @ “latin” | upper | dominus · lord of the house | A Roman lord in a toga standing in the open doorway of his villa, master of the house, columns and an atrium with a pool behind him, servants waiting. |
| elder | 45.0–47.3s | he2 @ “chakham” | upper | chakham · a wise person | A wise old elder in robes seated at the stone gate of an ancient Israelite city, teaching young listeners gathered around him, a scroll on his knee. |
| bezalel | 54.5–57.6s | he3 @ “bezalel” | upper | Exodus 31:1-5 · Bezalel | Bezalel, an ancient Hebrew master craftsman in robes, hammering a golden seven-branched lampstand at his workbench, chisels and gold leaf around him, the tabernacle tent rising in the desert behind. |
| daniel | 57.6–64.2s | he4 @ “daniel” | upper | Daniel 2:19-23 | Daniel kneeling in prayer at an open window in Babylon at night, hands raised in thanks, a beam of light falling on him from the sky, ziggurat towers outside. |
| scribes | 64.3–67.9s | gr1 @ “septuagint” | upper | The Septuagint · Alexandria | Scribes in ancient Alexandria copying a Hebrew scroll into Greek at long wooden tables, oil lamps and stacks of scrolls, the Pharos lighthouse seen through an arched window. |
| shipwright | 74.0–77.3s | gr2 @ “homer” | upper | Iliad 15.410-412 · the shipwright | An ancient Greek shipwright on a beach snapping a taut chalk line along a long ship's timber to cut it straight, hulls of war galleys on the sand behind him. |
| treasure | 77.2–79.5s | gr3 @ “job” | upper | Job 28:21 · hidden | A hidden treasure chest opening deep inside a dark cave, golden light pouring out over coins, jewels and old scrolls, the light reaching the cave walls. |
| gibeon | 85.5–89.8s | ev1 @ “solomon” | upper | 1 Kings 3:5 · Gibeon | Young King Solomon asleep on a mat beside a stone altar at Gibeon under a vast starry night sky, a crown set beside him, a ray of light coming down to him in a dream. |
| house | 95.9–98.2s | ev2 @ “living” | upper | Proverbs 9:1 · seven pillars | A house built on seven carved stone pillars standing open at dawn, a long table inside set with bread and wine, the doors thrown wide to the road. |

Code-drawn instead of generated: every Hebrew, Aramaic and Greek word, the root letters, the tabernacle plan, the chalk line, the vault, the heart, the pillars and the cards. Letters and diagrams need to be exact, and drawing them keeps them crisp at any size.

## Key frames

| | | | |
|---|---|---|---|
| ![](storyboard-001-wisdom/k01.jpg) | ![](storyboard-001-wisdom/k02.jpg) | ![](storyboard-001-wisdom/k03.jpg) | ![](storyboard-001-wisdom/k04.jpg) |
| ![](storyboard-001-wisdom/k05.jpg) | ![](storyboard-001-wisdom/k06.jpg) | ![](storyboard-001-wisdom/k07.jpg) | ![](storyboard-001-wisdom/k08.jpg) |
| ![](storyboard-001-wisdom/k09.jpg) | ![](storyboard-001-wisdom/k10.jpg) | ![](storyboard-001-wisdom/k11.jpg) | ![](storyboard-001-wisdom/k12.jpg) |

## Micah's notes: used here, and left for a longer episode

Used: Job 28:20 and 28:28 as the cold open, with Job 28:1-11 and 28:21-27 as plates; Colossians 2:3 as the answer to Job's "hidden"; Solomon at Gibeon (1 Kings 3:5-12), with the Hebrew of what he asked for and what he was given.

Left for a longer episode: Proverbs 1:7 ("the beginning of knowledge"), Proverbs 9:10, Colossians 2:2, 1 Corinthians 1:24, the full 1 Kings 3 story, and the reflection on repentance and temptation. "Sophomore" was left out: the "wise fool" origin is a folk etymology.

## Music

Placeholder pad for now. Micah's approved Suno sounds are noted in the project; drop the chosen track into `episodes/001-wisdom/music/` and set `music.file` in the spec.

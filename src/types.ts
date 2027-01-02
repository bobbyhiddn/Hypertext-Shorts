export type Word = { w: string; s: number; e: number };

export type Line = {
  id: string;
  text: string;
  cue: string;
  chip?: string; caption_break?: string;
  /** A verse shown on screen while the line plays. */
  quote?: { ref: string; translation?: string; text?: string };
  /** "Looks related, isn't": the reusable false-friend callout. */
  false_friend?: { looks_like: string; word: string; really: string; from?: string };
  start: number; // seconds
  end: number;
  audio: string; // per-line clip in the episode's public dir ("" when the narration is one take)
  words: Word[]; // absolute seconds
  timing: "aligned" | "estimated";
};

export type Segment = {
  id: string;
  label: string;
  start: number;
  end: number;
  lines: Line[];
};

export type Card = {
  /** the real card art, when fetched (public-relative paths) */
  face_src?: string;
  back_src?: string;
  face_asp?: number; // width / height of each picture (the current layout is 5:7)
  back_asp?: number;
  wordmark_src?: string; // HYPERTEXT, lifted off the card back for the title card
  emblem_src?: string;   // the aleph-omega emblem, lifted off the card back
  number: string;
  word: string;
  gloss: string;
  card_type: string;
  rarity: string;
  stats: { lore: number; context: number; complexity: number };
  ability: string;
  hebrew: string;
  hebrew_translit: string;
  aramaic?: string;
  aramaic_translit?: string;
  greek: string;
  greek_translit: string;
  ot_refs: string;
  nt_refs: string;
  hebrew_root?: string;
  root_translit?: string;
  root_gloss?: string;
  hebrew_pron?: string;
  aramaic_pron?: string;
  greek_pron?: string;
};

export type Timeline = {
  id: string;
  title: string;
  fps: number;
  width: number;
  height: number;
  duration: number;
  durationInFrames: number;
  segments: Segment[];
  warp: { start: number; end: number };
  sfx: { src: string; at: number; gain: number }[];
  music: { src: string; gain: number; duck?: number; start?: number | "warp"; pre?: number; under?: string } | null; // start: seconds, or "warp" to come in with the jump into the hypertext
  card: Card;
  verse: { ref: string; text: string; highlight: string; translation?: string; ask?: { ref: string; text: string } };
  look: { palette: string; tunnel: string; seed: number };
  game: { name: string; url: string | null };
  design: any;
  narration: { src: string; at: number } | null;
  /** Illustration plates from the spec, each shown while the narrator says what it shows. */
  illustrations?: Plate[];
};

export type Plate = {
  id: string;
  src: string; // file in the public dir
  echo?: string; // a callback: shows another plate's image again and rises from that plate's mark on the rail
  line: string; // shown from this line (or the word `from` in it)
  from?: string;
  until?: string; // "line" or "line:word": hidden as that starts; default the end of `line`
  place: "upper" | "backdrop";
  caption?: string;
  focus?: [number, number, number, number]; // neon episodes: the part of the picture to show, as left, top, right, bottom from 0 to 1 (past the edge adds dark)
};

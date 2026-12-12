export type Word = { w: string; s: number; e: number };

export type Line = {
  id: string;
  text: string;
  cue: string;
  chip?: string;
  start: number; // seconds
  end: number;
  audio: string; // file in the episode's public dir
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
  music: { src: string; gain: number } | null;
  card: Card;
  verse: { ref: string; text: string; highlight: string };
  look: { palette: string; tunnel: string; seed: number };
  game: { name: string; url: string | null };
};

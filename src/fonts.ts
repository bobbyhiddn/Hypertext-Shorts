import "@fontsource/noto-serif/400.css";
import "@fontsource/noto-serif/600.css";
import "@fontsource/noto-serif/400-italic.css";
import "@fontsource/noto-serif-hebrew/400.css";
import "@fontsource/noto-serif-hebrew/600.css";
import "@fontsource/space-mono/400.css";
import "@fontsource/space-mono/700.css";
import "@fontsource/orbitron/700.css";
import "@fontsource/orbitron/900.css";
import { continueRender, delayRender } from "remotion";

export const FONT = {
  serif: '"Noto Serif", serif',
  hebrew: '"Noto Serif Hebrew", "Noto Serif", serif',
  mono: '"Space Mono", monospace',
  display: '"Orbitron", sans-serif',
};

// Hold every frame until the fonts that carry the Hebrew and Greek are really loaded.
const handle = delayRender("fonts");
Promise.all([
  document.fonts.load('400 64px "Noto Serif"', "WISDOM σοφία"),
  document.fonts.load('600 64px "Noto Serif"', "σοφία"),
  document.fonts.load('400 40px "Noto Serif"', "ἀλλ᾽ ὥς παλάμῃσι εἰδῇ ὑποθημοσύνῃσιν Ἀθήνης"),
  document.fonts.load('400 64px "Noto Serif Hebrew"', "חָכְמָה"),
  document.fonts.load('600 64px "Noto Serif Hebrew"', "חָכְמָה"),
  document.fonts.load('400 32px "Space Mono"', "ABC"),
  document.fonts.load('700 32px "Space Mono"', "ABC"),
  document.fonts.load('900 64px "Orbitron"', "HYPERTEXT"),
  document.fonts.load('700 64px "Orbitron"', "HYPERTEXT"),
]).then(() => document.fonts.ready).then(() => continueRender(handle));

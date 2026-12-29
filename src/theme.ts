// Seven palettes, one per mood. Each episode picks one in its spec.
export type Palette = {
  skyTop: string; skyMid: string; horizon: string; floor: string;
  sunA: string; sunB: string; grid: string; grid2: string;
  accent: string; cyan: string; text: string; dim: string;
};

export const PALETTES: Record<string, Palette> = {
  dawn:   { skyTop: "#07021a", skyMid: "#22093f", horizon: "#7a2466", floor: "#0d0222", sunA: "#ffd76e", sunB: "#ff4f8b", grid: "#ff3fd0", grid2: "#3ce6ff", accent: "#ffcf5c", cyan: "#62f2ff", text: "#f7efff", dim: "#b9a6d8" },
  ember:  { skyTop: "#0c0205", skyMid: "#2c0614", horizon: "#8a1f2a", floor: "#120206", sunA: "#ffb347", sunB: "#ff3b3b", grid: "#ff5a3c", grid2: "#ffd25e", accent: "#ffb347", cyan: "#ffe08a", text: "#fff2ea", dim: "#d6a99a" },
  tide:   { skyTop: "#010814", skyMid: "#062a44", horizon: "#0f5c7a", floor: "#010a14", sunA: "#9ff7ff", sunB: "#2b8cff", grid: "#2bd4ff", grid2: "#9a6bff", accent: "#7ef9ff", cyan: "#c6ffff", text: "#eefcff", dim: "#9cc6d6" },
  orchid: { skyTop: "#0b0118", skyMid: "#30063f", horizon: "#9b2d8f", floor: "#10011c", sunA: "#ff9bf2", sunB: "#8a3dff", grid: "#d94fff", grid2: "#ff7ac8", accent: "#ffb0f5", cyan: "#e0b5ff", text: "#fdf0ff", dim: "#c9a6d8" },
  jade:   { skyTop: "#010d09", skyMid: "#06301f", horizon: "#13684a", floor: "#010e08", sunA: "#d6ff8a", sunB: "#1fd19a", grid: "#26f0a8", grid2: "#c4ff5e", accent: "#c8ff7a", cyan: "#8affd8", text: "#efffef", dim: "#a6d6bd" },
  frost:  { skyTop: "#04060f", skyMid: "#1a2140", horizon: "#4b5a8f", floor: "#05070f", sunA: "#ffffff", sunB: "#8fb4ff", grid: "#a9c4ff", grid2: "#ffffff", accent: "#e6eeff", cyan: "#bfe3ff", text: "#f4f7ff", dim: "#a9b3cc" },
  abyss:  { skyTop: "#0b0426", skyMid: "#42076b", horizon: "#ff2a76", floor: "#070318", sunA: "#ffd64d", sunB: "#ff1480", grid: "#ff3fd0", grid2: "#62f2ff", accent: "#ffcf5c", cyan: "#62f2ff", text: "#fdf6ff", dim: "#b9a6d8" },
  gilt:   { skyTop: "#03041a", skyMid: "#0f1748", horizon: "#3b3f8f", floor: "#040620", sunA: "#ffe39a", sunB: "#ffb03a", grid: "#ffcf5c", grid2: "#62f2ff", accent: "#ffcf5c", cyan: "#62f2ff", text: "#fbf6ff", dim: "#a9b0d8" },
};

export const HORIZON = 1180; // y of the grid horizon in a 1080x1920 frame
export const CENTER = { x: 540, y: 700 };

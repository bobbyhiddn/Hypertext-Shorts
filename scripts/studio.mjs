// npm run studio -- 001-wisdom : opens Remotion Studio on an episode that has been built once.
import { spawnSync } from "node:child_process";
const ep = process.argv[2];
if (!ep) { console.error("usage: npm run studio -- <episode-id>"); process.exit(1); }
spawnSync("npx", ["remotion", "studio", "src/index.ts", "--public-dir", `episodes/${ep}/.build/public`], { stdio: "inherit" });

// Renders a composition: node render.mjs [id] [out.mp4]. Uses the machine's headless Chrome.
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "node:path";
const id = process.argv[2] || "Film"; const out = process.argv[3] || `out/${id}.mp4`;
const browserExecutable = process.env.REMOTION_CHROME || "/opt/pw-browsers/chromium_headless_shell-1243/chrome-linux/headless_shell";
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id, browserExecutable });
let last = -1;
await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: out, browserExecutable, concurrency: Number(process.env.CONC || 4), crf: 18,
  onProgress: ({ progress }) => { const p = Math.floor(progress * 20); if (p !== last) { last = p; process.stdout.write(`${p * 5}% `); } } });
console.log("\n" + out);

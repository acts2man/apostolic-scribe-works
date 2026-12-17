// One still per scene (at 70% of it), for review: node stills.mjs [ids…]
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path"; import fs from "node:fs";
const CLOUD = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const browserExecutable = process.env.REMOTION_CHROME || (fs.existsSync(CLOUD) ? CLOUD : undefined);
const m = JSON.parse(fs.readFileSync("src/manifest.json", "utf8"));
const only = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: "Film", browserExecutable });
fs.mkdirSync("out/stills", { recursive: true });
for (const [i, s] of m.scenes.entries()) {
  if (only.length && !only.includes(s.id)) continue;
  const frame = s.from + Math.round(s.dur * (Number(process.env.AT || 0.7)));
  await renderStill({ composition, serveUrl, output: `out/stills/${String(i + 1).padStart(2, "0")}-${s.id}.png`, frame, browserExecutable, scale: 0.5 });
  process.stdout.write(s.id + " ");
}
console.log();

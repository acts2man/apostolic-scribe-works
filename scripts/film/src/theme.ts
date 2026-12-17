import { continueRender, delayRender, staticFile } from "remotion";
import FONTS from "./fonts.json";

// The site's faces, from public/fonts (fetched once from Google Fonts: Remotion's renderer cannot always reach
// fonts.gstatic.com itself). The render waits until every face is loaded.
const wait = delayRender("fonts");
Promise.all((FONTS as [string, string, string, string][]).map(([family, style, weight, file]) => {
  const face = new FontFace(family, `url(${staticFile(`fonts/${file}`)}) format("woff2")`, { style, weight });
  document.fonts.add(face); return face.load();
})).then(() => continueRender(wait)).catch((e) => { console.error(e); continueRender(wait); });

export const serif = "'Cormorant Garamond', Georgia, serif";
export const sans = "Manrope, 'Helvetica Neue', Arial, sans-serif";
export const read = "'EB Garamond', Georgia, serif";

export const C = {
  ink: "#0b1018", navy: "#1a2332", navy2: "#243149", gold: "#c9952b", gold2: "#d9b46a", cream: "#f3ede2",
  muted: "#bdb5a7", dim: "#8d8678", line: "rgba(217,180,106,.35)",
};
export const FPS = 30;

/** Card colours (owner, 2026-12-17: cards must not be the colour of the background). Each has a light face,
 *  a strong edge and dark ink, so it stands off the navy. */
export const P = {
  paper: { face: "#f6f0e4", edge: "#d9b46a", ink: "#1a2332", sub: "#5d5446" },
  amber: { face: "#f5c15b", edge: "#c98a1b", ink: "#2a1c05", sub: "#5c3f0c" },
  teal: { face: "#3fb3a1", edge: "#1f7f72", ink: "#05231f", sub: "#0f4a42" },
  sky: { face: "#5fa3e6", edge: "#2f6fb4", ink: "#071a2e", sub: "#123a63" },
  violet: { face: "#9a7be0", edge: "#6a4bb8", ink: "#160c2e", sub: "#38246b" },
  coral: { face: "#ec7b62", edge: "#b8493a", ink: "#2b0b05", sub: "#5e2216" },
  green: { face: "#7cc27a", edge: "#3f8a45", ink: "#0a2209", sub: "#22501f" },
};
export type Hue = keyof typeof P;

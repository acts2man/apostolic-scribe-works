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

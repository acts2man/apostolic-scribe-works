import type { jsPDF as Pdf } from "jspdf";
import { fontData } from "@/lib/pdfPaper";
import type { Block, Run } from "@/lib/manuscriptDoc";
import eb400 from "@/assets/fonts/EBGaramond-400.ttf?url";
import eb400i from "@/assets/fonts/EBGaramond-400i.ttf?url";
import eb700 from "@/assets/fonts/EBGaramond-700.ttf?url";
import eb700i from "@/assets/fonts/EBGaramond-700i.ttf?url";
import mr600 from "@/assets/fonts/Manrope-600.ttf?url";
import heb from "@/assets/fonts/NotoSerifHebrew-400.ttf?url";

/** The manuscript as a letter-size PDF in the app's own typefaces, marked exactly as it is on screen. */
const FONTS = { read: eb400, readI: eb400i, readB: eb700, readBI: eb700i, ui: mr600, heb } as const;
type Font = keyof typeof FONTS;
const INK = "#1b2028", SOFT = "#555c66", GOLD = "#7a602d", BAR = "#a2844a", LINE = "#cfc6b0";
/** The screen's highlighter (#ffe95c at 55%) on white paper. */
const YELLOW = "#fff3a5";
const PAGE = { w: 612, h: 792, x: 72, top: 68, bottom: 722 };
const HEBREW = /[\u0590-\u05ff\ufb1d-\ufb4f]/;
/**
 * Hebrew is read from the right, and the PDF draws characters in the order it is given: the last goes first. A vowel point
 * comes out just before its letter, which is where this typeface expects it: it has no width and is drawn over what follows.
 */
export const rightToLeft = (s: string) => Array.from(s).reverse().join("");
/** Shin and sin differ only in the side their dot is on, so each is drawn as the one letter made for it. */
const shinSin = (s: string) => s.replace(/\u05e9([\u05b0-\u05bd]*)\u05c1/g, "\ufb2a$1").replace(/\u05e9([\u05b0-\u05bd]*)\u05c2/g, "\ufb2b$1");

const LOOK = {
  h1: { size: 23, lead: 1.22, before: 0, after: 12 },
  h2: { size: 16, lead: 1.25, before: 22, after: 7 },
  h3: { size: 9.6, lead: 1.4, before: 14, after: 5 },
  p: { size: 13.5, lead: 1.5, before: 0, after: 9 },
  quote: { size: 13.5, lead: 1.5, before: 0, after: 11 },
} as const;

interface Tok { s: string; w: number; font: Font; run: Run; space: boolean }
interface Line { toks: Tok[]; w: number }

export async function drawManuscript(title: string, blocks: Block[], load = fontData): Promise<{ pdf: Pdf; /** Characters none of the typefaces have. */ missing: string[] }> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "pt", format: "letter", compress: true, putOnlyUsedFonts: true });
  const needsHebrew = blocks.some((b) => b.runs.some((r) => HEBREW.test(r.text)));
  const names = (Object.keys(FONTS) as Font[]).filter((f) => f !== "heb" || needsHebrew);
  const data = await Promise.all(names.map((f) => load(FONTS[f])));
  const has = {} as Record<Font, (code: number) => boolean>;
  names.forEach((f, i) => {
    pdf.addFileToVFS(`${f}.ttf`, data[i]);
    pdf.addFont(`${f}.ttf`, f, "normal");
    pdf.setFont(f, "normal");
    const meta = (pdf.getFont() as unknown as { metadata: { characterToGlyph(code: number): number } }).metadata;
    has[f] = (code) => meta.characterToGlyph(code) > 0;
  });
  pdf.setProperties({ title, creator: "MinistryOS" });

  const missing = new Set<string>();
  const width = (s: string, font: Font, size: number) => { pdf.setFont(font, "normal"); pdf.setFontSize(size); return pdf.getTextWidth(s); };

  /** A run cut wherever the typeface has to change, so a Greek, Hebrew or arrow character still prints. */
  const cut = (text: string, want: Font): Array<{ s: string; font: Font }> => {
    const out: Array<{ s: string; font: Font }> = [];
    for (let ch of shinSin(text)) {
      if (/[\u00a0\u2000-\u200a\u202f]/.test(ch)) ch = " ";
      // eslint-disable-next-line no-misleading-character-class -- single characters that print nothing
      if (/[\u200b-\u200f\u2028-\u202e\u2060\ufe0f\ufeff]/.test(ch)) continue;
      const code = ch.codePointAt(0)!;
      const font = code > 0xffff ? undefined : [want, "read" as Font, "readB" as Font, "heb" as Font].find((f) => has[f]?.(code));
      if (!font) { missing.add(ch); continue; }
      const last = out[out.length - 1];
      if (last && last.font === font) last.s += ch; else out.push({ s: ch, font });
    }
    // Between two Hebrew words the space belongs to them, or the words would be laid out left to right.
    return out.reduce<typeof out>((all, p) => {
      const a = all[all.length - 1], b = all[all.length - 2];
      if (p.font === "heb" && a && !a.s.trim() && b?.font === "heb") { all.pop(); b.s += a.s + p.s; } else all.push(p);
      return all;
    }, []);
  };

  const wrap = (block: Block, look: { size: number }, max: number): Line[] => {
    const heading = block.kind === "h1" || block.kind === "h2" || block.kind === "h3";
    const lines: Line[] = [{ toks: [], w: 0 }];
    let word: Tok[] = [], wordW = 0;
    const flush = () => {
      if (!word.length) return;
      let line = lines[lines.length - 1];
      if (line.w + wordW > max && line.toks.some((t) => !t.space)) { line = { toks: [], w: 0 }; lines.push(line); }
      for (const t of word) {
        // One word wider than the page (a pasted link): cut it.
        if (line.w + t.w > max && t.w > max) {
          for (const ch of t.s) {
            const w = width(ch, t.font, look.size);
            if (line.w + w > max) { line = { toks: [], w: 0 }; lines.push(line); }
            line.toks.push({ ...t, s: ch, w }); line.w += w;
          }
          continue;
        }
        line.toks.push(t); line.w += t.w;
      }
      word = []; wordW = 0;
    };
    for (const run of block.runs) {
      const italic = run.italic || block.kind === "quote";
      const want: Font = heading ? "ui" : run.bold ? (italic ? "readBI" : "readB") : italic ? "readI" : "read";
      run.text.split("\n").forEach((part, i) => {
        if (i) { flush(); lines.push({ toks: [], w: 0 }); }
        for (const piece of cut(block.kind === "h3" ? part.toUpperCase() : part, want)) {
          for (const s of piece.s.split(/( +)/)) {
            if (!s) continue;
            const t: Tok = { s, w: width(s, piece.font, look.size), font: piece.font, run, space: !s.trim() };
            if (t.space) { flush(); const l = lines[lines.length - 1]; l.toks.push(t); l.w += t.w; } else { word.push(t); wordW += t.w; }
          }
        }
      });
    }
    flush();
    for (const l of lines) while (l.toks.length && l.toks[l.toks.length - 1].space) l.w -= l.toks.pop()!.w;
    return lines;
  };

  let y = PAGE.top;
  const turn = () => { pdf.addPage(); y = PAGE.top; };
  const drawLine = (line: Line, x0: number, base: number, size: number, color: string) => {
    // Neighbouring words in the same style are drawn as one, so the text can be selected and copied as sentences.
    const parts: Tok[] = [];
    for (const t of line.toks) {
      const p = parts[parts.length - 1];
      if (p && p.font === t.font && p.run.highlight === t.run.highlight && !p.run.underline === !t.run.underline && !p.run.strike === !t.run.strike) { p.s += t.s; p.w += t.w; } else parts.push({ ...t });
    }
    let x = x0;
    for (const p of parts) {
      if (p.run.highlight) { pdf.setFillColor(p.run.highlight === "yellow" ? YELLOW : `#${p.run.highlight}`); pdf.rect(x - 0.6, base - size * 0.82, p.w + 1.2, size * 1.12, "F"); }
      x += p.w;
    }
    x = x0;
    pdf.setTextColor(color); pdf.setDrawColor(color); pdf.setLineWidth(0.7);
    for (const p of parts) {
      pdf.setFont(p.font, "normal"); pdf.setFontSize(size);
      if (p.s.trim()) pdf.text(p.font === "heb" ? rightToLeft(p.s) : p.s, x, base);
      if (p.run.underline) pdf.line(x, base + size * 0.13, x + p.w, base + size * 0.13);
      if (p.run.strike) pdf.line(x, base - size * 0.24, x + p.w, base - size * 0.24);
      x += p.w;
    }
  };

  blocks.forEach((b, i) => {
    if (b.kind === "page") { if (i) turn(); return; }
    if (b.kind === "rule") {
      if (y > PAGE.bottom - 30) { turn(); return; }
      y += 6; pdf.setDrawColor(LINE); pdf.setLineWidth(0.7); pdf.line(PAGE.x, y, PAGE.w - PAGE.x, y); y += 14;
      return;
    }
    const look = LOOK[b.kind], heading = b.kind[0] === "h", h = look.size * look.lead;
    const indent = b.list ? 20 * (b.list.level + 1) : b.kind === "quote" ? 16 : 0;
    const x = PAGE.x + indent, max = PAGE.w - PAGE.x - x;
    const lines = wrap(b, look, max);
    if (y > PAGE.top) y += look.before;
    // A heading stays with the first lines under it, and a paragraph never leaves one line alone on a page.
    if (y + h * (heading ? lines.length : Math.min(2, lines.length)) + (heading ? 50 : 0) > PAGE.bottom && y > PAGE.top) turn();
    lines.forEach((line, n) => {
      const left = lines.length - n;
      if (y + h > PAGE.bottom || (left === 2 && lines.length > 3 && y + h * 2 > PAGE.bottom)) turn();
      const base = y + h / 2 + look.size * 0.3;
      if (b.kind === "quote") { pdf.setDrawColor(BAR); pdf.setLineWidth(1.4); pdf.line(PAGE.x + 1, y, PAGE.x + 1, y + h); }
      if (!n && b.list?.marker) {
        const w = width(b.list.marker, "read", look.size);
        pdf.setTextColor(GOLD); pdf.text(b.list.marker, x - 7 - w, base);
      }
      const off = b.align === "center" ? (max - line.w) / 2 : b.align === "right" ? max - line.w : 0;
      drawLine(line, x + off, base, look.size, b.kind === "h3" ? GOLD : b.kind === "quote" ? SOFT : INK);
      y += h;
    });
    y += b.list && blocks[i + 1]?.list ? 3.5 : look.after;
  });

  const pages = pdf.getNumberOfPages();
  if (pages > 1) for (let p = 1; p <= pages; p++) {
    pdf.setPage(p);
    const s = `${p} / ${pages}`;
    const w = width(s, "read", 9.5);
    pdf.setTextColor(SOFT); pdf.text(s, (PAGE.w - w) / 2, 756);
  }
  return { pdf, missing: [...missing] };
}

/**
 * A manuscript as plain blocks and runs, read from the HTML the editors keep. The PDF and the Word file are both
 * made from this, so they cannot disagree about which words are bold, highlighted or italic.
 */
export interface Run {
  /** "\n" is a line break inside the paragraph. */
  text: string;
  bold?: boolean; italic?: boolean; underline?: boolean; strike?: boolean;
  /** "yellow", or the colour a pasted highlight came with, as RRGGBB. */
  highlight?: string;
}
export type BlockKind = "h1" | "h2" | "h3" | "p" | "quote" | "rule" | "page";
export interface Block {
  kind: BlockKind;
  runs: Run[];
  align?: "center" | "right" | "justify";
  /** `marker` is missing on a list item's second paragraph. `id` tells one list from the next. */
  list?: { id: number; level: number; ordered: boolean; marker?: string; n: number };
}
type Style = Omit<Run, "text">;

const INLINE: Record<string, Style> = {
  STRONG: { bold: true }, B: { bold: true }, EM: { italic: true }, I: { italic: true },
  U: { underline: true }, A: { underline: true }, S: { strike: true }, STRIKE: { strike: true }, DEL: { strike: true },
};
const BLOCK = new Set(["P", "DIV", "H1", "H2", "H3", "H4", "H5", "H6", "UL", "OL", "LI", "BLOCKQUOTE", "PRE", "HR", "SECTION", "TABLE", "TBODY", "THEAD", "TR", "TD", "TH"]);

function colour(el: HTMLElement): string {
  const raw = (el.style.backgroundColor || el.getAttribute("data-color") || "").trim().toLowerCase();
  const rgb = raw.match(/^rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)/);
  const hex = rgb ? rgb.slice(1, 4).map((n) => Number(n).toString(16).padStart(2, "0")).join("") : raw.match(/^#([0-9a-f]{6})$/)?.[1];
  return !hex || hex === "ffff00" ? "yellow" : hex;
}

export function readManuscript(html: string): Block[] {
  const root = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html").body.firstElementChild as HTMLElement;
  const blocks: Block[] = [];
  let lists = 0;
  let open: Block | null = null;

  const walk = (node: Node, base: Omit<Block, "runs">, style: Style) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node as Text).data.replace(/[\r\n\t]+/g, " ");
      // The spaces between two blocks are not a paragraph.
      if (!open && !text.trim()) return;
      if (!open) { open = { ...base, runs: [] }; blocks.push(open); }
      open.runs.push({ text, ...style });
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement, tag = el.tagName;
    if (tag === "BR") {
      if (!open) { open = { ...base, runs: [] }; blocks.push(open); }
      open.runs.push({ text: "\n", ...style });
      return;
    }
    if (tag === "HR") { open = null; blocks.push({ kind: el.hasAttribute("data-page") ? "page" : "rule", runs: [] }); return; }
    if (!BLOCK.has(tag)) {
      const next = { ...style, ...INLINE[tag] };
      if (tag === "MARK") next.highlight = colour(el);
      el.childNodes.forEach((c) => walk(c, base, next));
      return;
    }
    open = null;
    const align = el.style.textAlign;
    const here: Omit<Block, "runs"> = { ...base };
    if (align === "center" || align === "right" || align === "justify") here.align = align;
    if (/^H[1-6]$/.test(tag)) here.kind = tag === "H1" ? "h1" : tag === "H2" ? "h2" : "h3";
    if (tag === "BLOCKQUOTE") here.kind = "quote";
    if (tag === "UL" || tag === "OL") {
      const ordered = tag === "OL", id = ++lists, level = (base.list?.level ?? -1) + 1;
      let n = Number(el.getAttribute("start")) || 1;
      Array.from(el.children).forEach((li) => {
        const from = blocks.length;
        open = null;
        li.childNodes.forEach((c) => walk(c, { ...here, list: { id, level, ordered, n } }, style));
        const first = blocks.slice(from).find((b) => b.list?.id === id);
        if (first) first.list = { ...first.list!, marker: ordered ? `${n}.` : "•" };
        n++;
      });
    } else {
      const from = blocks.length;
      el.childNodes.forEach((c) => walk(c, here, style));
      // An empty paragraph is a blank line on screen, so it is one on paper.
      if (tag === "P" && blocks.length === from) blocks.push({ ...here, runs: [] });
    }
    open = null;
  };
  root.childNodes.forEach((c) => walk(c, { kind: "p" }, {}));

  while (blocks.length && blocks[blocks.length - 1].kind === "p" && !blockText(blocks[blocks.length - 1]).trim()) blocks.pop();
  // A break that ends a paragraph shows nothing on screen.
  for (const b of blocks) while (b.runs.length > 1 && b.runs[b.runs.length - 1].text === "\n") b.runs.pop();
  // The anchor statement is the italic line under the title; on screen it is set as a pull quote.
  if (blocks[0]?.kind === "h1" && blocks[1]?.kind === "p" && blocks[1].runs.length && blocks[1].runs.every((r) => r.italic || !r.text.trim())) blocks[1].kind = "quote";
  return blocks;
}

export const blockText = (b: Block) => b.runs.map((r) => r.text).join("");
export const hasWords = (blocks: Block[]) => blocks.some((b) => b.kind !== "h1" && b.kind !== "h2" && blockText(b).trim());

/** The words alone, for a place that takes no formatting. */
export function manuscriptText(blocks: Block[]): string {
  const out: string[] = [];
  let last: Block | null = null;
  for (const b of blocks) {
    const words = blockText(b).trim();
    if (!words) continue;
    const line = b.list ? `${"  ".repeat(b.list.level)}${b.list.marker ? `${b.list.marker} ` : "  "}${words}` : b.kind === "h2" ? words.toUpperCase() : words;
    out.push(last ? (last.list && b.list ? "\n" : "\n\n") : "", line);
    last = b;
  }
  return out.join("");
}

export const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** The message as the builder shows it: title, anchor statement, then each section under its name. */
export function messageHtml(title: string, anchor: string, parts: Array<{ label: string; html: string }>): string {
  return `<h1>${escapeHtml(title)}</h1>${anchor.trim() ? `<p><em>“${escapeHtml(anchor.trim())}”</em></p><hr>` : ""}${parts.map((p) => `<h2>${escapeHtml(p.label)}</h2>${p.html}`).join("")}`;
}

export const fileName = (title: string, ext: string) =>
  `${title.replace(/[\\/:*?"<>|\p{Cc}]+/gu, " ").replace(/\s+/g, " ").trim().replace(/^\.+|\.+$/g, "").slice(0, 80).trim() || "Message"}.${ext}`;

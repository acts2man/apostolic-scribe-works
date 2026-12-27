/**
 * The preacher's own bold, highlight and italics, put on a finished manuscript.
 *
 * The writer on the server (`apply-emphasis`) only answers with marks: "line 12, bold, these words".
 * Everything that touches the manuscript happens here, and it can only wrap words that are already
 * on the page. After every change the text is compared with what it was; if one character differs
 * the original comes back untouched.
 *
 * A "line" is what the preacher sees as one: a paragraph, a list item, or a stretch between breaks.
 */

export type MarkKind = "b" | "h" | "i";
/** One mark on one line (0-based) of the lines that were sent. `text` "*" means the whole line. */
export interface EmphasisMark { line: number; kind: MarkKind; text: string }

const BOLD = 1, HIGHLIGHT = 2, ITALIC = 4;
const FLAG: Record<MarkKind, number> = { b: BOLD, h: BOLD | HIGHLIGHT, i: ITALIC };
const TAG_FLAG: Record<string, number> = { STRONG: BOLD, B: BOLD, MARK: HIGHLIGHT, EM: ITALIC, I: ITALIC };
const BLOCKS = new Set(["P", "DIV", "H1", "H2", "H3", "H4", "H5", "H6", "UL", "OL", "LI", "BLOCKQUOTE", "PRE", "HR", "TABLE", "TR", "TD", "TH"]);
/** His highlight is rare: about 4 words in 100. Past this share of the words so far, a highlight becomes bold only. */
const HIGHLIGHT_SHARE = 0.045;
/** Room for the first one, near the top of a section. */
const HIGHLIGHT_START = 8;

interface Line { nodes: Text[]; text: string; heading: boolean }

function parse(html: string): HTMLElement {
  return new DOMParser().parseFromString(`<div>${html}</div>`, "text/html").body.firstElementChild as HTMLElement;
}

function linesOf(root: HTMLElement): Line[] {
  const lines: Line[] = [];
  let open: Line | null = null;
  const walk = (node: Node, heading: boolean) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const t = node as Text;
      if (!t.data) return;
      if (!open) { open = { nodes: [], text: "", heading }; lines.push(open); }
      open.nodes.push(t);
      open.text += t.data;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const tag = (node as Element).tagName;
    if (tag === "BR") { open = null; return; }
    const block = BLOCKS.has(tag);
    if (block) open = null;
    node.childNodes.forEach((c) => walk(c, heading || /^H[1-6]$/.test(tag)));
    if (block) open = null;
  };
  walk(root, false);
  return lines.filter((l) => l.text.trim());
}

/** The marks each character already carries. */
function flagsOf(line: Line, root: HTMLElement): number[] {
  const flags: number[] = [];
  for (const n of line.nodes) {
    let f = 0;
    for (let el = n.parentElement; el && el !== root; el = el.parentElement) f |= TAG_FLAG[el.tagName] ?? 0;
    for (let i = 0; i < n.data.length; i++) flags.push(f);
  }
  return flags;
}

/** Rewrite every line's marks. `want` gets a line and the marks it has, and answers with the marks it should have. */
function rewrite(html: string, want: (line: Line, has: number[]) => number[]): string {
  if (!html.trim()) return html;
  const root = parse(html);
  const before = root.textContent;
  let lines = linesOf(root);
  const next = lines.map((l) => {
    const has = flagsOf(l, root);
    return l.heading ? has : want(l, has);
  });
  root.querySelectorAll("strong, b, mark, em, i").forEach((el) => el.replaceWith(...Array.from(el.childNodes)));
  // Unwrapping leaves text in pieces; join them, so one run of words gets one mark.
  root.normalize();
  lines = linesOf(root);
  lines.forEach((line, li) => {
    let at = 0;
    for (const node of line.nodes) {
      const text = node.data;
      const flags = next[li].slice(at, at + text.length);
      at += text.length;
      if (!flags.some(Boolean)) continue;
      const out = document.createDocumentFragment();
      for (let i = 0; i < text.length;) {
        let j = i + 1;
        while (j < text.length && flags[j] === flags[i]) j++;
        let piece: Node = document.createTextNode(text.slice(i, j));
        for (const [flag, tag] of [[HIGHLIGHT, "mark"], [ITALIC, "em"], [BOLD, "strong"]] as const) {
          if (!(flags[i] & flag)) continue;
          const el = document.createElement(tag);
          el.appendChild(piece);
          piece = el;
        }
        out.appendChild(piece);
        i = j;
      }
      node.replaceWith(out);
    }
  });
  // The one promise this feature makes: not a word changes.
  return root.textContent === before ? root.innerHTML : html;
}

/** Marks by the text of the line they belong to; the same sentence twice keeps its own marks each time. */
type ByLine = Map<string, number[][]>;
const push = (m: ByLine, text: string, flags: number[]) => { const q = m.get(text); if (q) q.push(flags); else m.set(text, [flags]); };
const take = (m: ByLine, text: string): number[] | undefined => { const q = m.get(text); return q && (q.length > 1 ? q.shift() : q[0]); };

function marksByLine(html: string): ByLine {
  const map: ByLine = new Map();
  if (!html.trim()) return map;
  const root = parse(html);
  linesOf(root).forEach((l) => push(map, l.text, flagsOf(l, root)));
  return map;
}

/** The lines to send for marking: everything but headings, which are already set apart. */
export function linesForEmphasis(html: string): string[] {
  return html.trim() ? linesOf(parse(html)).filter((l) => !l.heading).map((l) => l.text) : [];
}

// Same length in, same length out, so a position found in one is a position in the other.
const plainQuotes = (s: string) => s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\u00a0/g, " ");
const isWord = (c: string | undefined) => !!c && /[\p{L}\p{N}]/u.test(c);

/** Where `phrase` sits in `line`, on whole words only, looking from `from` and then from the start. */
function locate(line: string, phrase: string, from: number): number {
  const search = (start: number) => {
    for (let a = line.indexOf(phrase, start); a >= 0; a = line.indexOf(phrase, a + 1)) {
      const z = a + phrase.length;
      if (!(isWord(line[a - 1]) && isWord(line[a])) && !(isWord(line[z - 1]) && isWord(line[z]))) return a;
    }
    return -1;
  };
  const a = search(from);
  return a >= 0 || from === 0 ? a : search(0);
}

function flagsFromMarks(sent: string[], marks: EmphasisMark[]): ByLine {
  const flags = sent.map((t) => new Array<number>(t.length).fill(0));
  const next: Record<string, number> = {};
  const count = (t: string) => t.split(/\s+/).filter(Boolean).length;
  let soFar = 0;
  const wordsThrough = sent.map((t) => (soFar += count(t)));
  let highlightedWords = 0;
  const highlighted = new Set<number>();
  for (const m of marks) {
    const line = sent[m.line];
    if (line === undefined || !FLAG[m.kind] || !m.text.trim()) continue;
    let a = 0, z = line.length;
    if (m.text.trim() === "*") {
      while (a < z && /\s/.test(line[a])) a++;
      while (z > a && /\s/.test(line[z - 1])) z--;
    } else {
      const phrase = plainQuotes(m.text.trim());
      const key = `${m.line}${m.kind}`;
      a = locate(plainQuotes(line), phrase, next[key] ?? 0);
      if (a < 0) continue; // not his words: no mark
      z = a + phrase.length;
      next[key] = z;
    }
    let flag = FLAG[m.kind];
    if (m.kind === "h") {
      const after = highlightedWords + count(line.slice(a, z));
      if (highlighted.has(m.line) || after > HIGHLIGHT_START + HIGHLIGHT_SHARE * wordsThrough[m.line]) flag = BOLD;
      else { highlightedWords = after; highlighted.add(m.line); }
    }
    for (let i = a; i < z; i++) flags[m.line][i] |= flag;
  }
  const map: ByLine = new Map();
  sent.forEach((t, i) => push(map, t, flags[i]));
  return map;
}

const both = (a: number[], b: number[]) => a.map((f, i) => f | (b[i] ?? 0));

/**
 * Put the marks on. Lines are matched by their own text, so words typed while the marks were being
 * chosen are safe: a line that changed is simply left as it is. `skip` leaves out lines already styled.
 */
export function applyEmphasis(html: string, sent: string[], marks: EmphasisMark[], skip?: Set<string>): string {
  const map = flagsFromMarks(sent, marks);
  return rewrite(html, (l, has) => {
    const add = skip?.has(l.text) ? undefined : take(map, l.text);
    return add ? both(has, add) : has;
  });
}

/** New wording of a section (the assistant edited it): the lines that did not change keep their marks. */
export function carryEmphasis(styledHtml: string, newHtml: string): string {
  const map = marksByLine(styledHtml);
  return rewrite(newHtml, (l, has) => { const old = take(map, l.text); return old ? both(has, old) : has; });
}

/** Take the style off. A line that is as it was before gets back exactly what it had; a newer line goes plain. */
export function removeEmphasis(html: string, beforeHtml: string): string {
  const map = marksByLine(beforeHtml);
  return rewrite(html, (l, has) => take(map, l.text) ?? has.map((f) => f & ITALIC));
}

/** Lines written since the style went on. */
export function unstyledLines(html: string, beforeHtml: string): string[] {
  const known = new Set(linesForEmphasis(beforeHtml));
  return linesForEmphasis(html).filter((t) => !known.has(t));
}

export const hasMarks = (html: string | undefined) => /<(strong|b|mark)\b/i.test(html ?? "");

/**
 * The message as HTML for the clipboard, so bold, highlight and italics arrive in Word or Google Docs.
 * Word ignores <mark>, so the highlight travels as an inline colour. Give it cleaned HTML.
 */
export function clipboardHtml(title: string, parts: Array<{ label: string; html: string }>): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const body = parts.map((p) => `<h2>${esc(p.label)}</h2>${p.html
    .replace(/<mark\b[^>]*>/gi, '<span style="background-color:#ffff00;mso-highlight:yellow">')
    .replace(/<\/mark>/gi, "</span>")}`).join("");
  return `${title ? `<h1>${esc(title)}</h1>` : ""}${body}`;
}

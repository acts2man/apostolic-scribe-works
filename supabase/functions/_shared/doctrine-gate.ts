// The doctrine check that runs AFTER something is written and BEFORE a member sees it.
//
// PROHIBITED_PATTERNS is the one list of phrases that may never be shown (study-engine reads it too).
// enforceDoctrine() reads every line of a piece of work, repairs what is wrong, and reads it again.
// Work that still fails is refused: the caller throws, and the member's credits go back.
// (checkDoctrine in doctrine-check.ts, used by sermons and studies, repairs what it can and keeps the text.
// Papers handed to a class are held to the stricter rule. What counts as a violation is one list, there.)

import { DOCTRINAL_ENGINE } from "./doctrinal-voice.ts";
import { PROHIBITED_RULES } from "./doctrine-check.ts";

export const PROHIBITED_PATTERNS: RegExp[] = [
  /\bpersons?\s+of\s+the\s+(godhead|trinity)\b/i,
  /\bthree\s+persons\b/i,
  /\bdistinct\s+persons\b/i,
  /\bco-?equal\s+persons?\b/i,
  /\bco-?eternal\s+persons?\b/i,
  /\bsecond\s+person\s+of\s+the\s+(trinity|godhead)\b/i,
  /\bthird\s+person\s+of\s+the\s+(trinity|godhead)\b/i,
  /\bfirst\s+person\s+of\s+the\s+(trinity|godhead)\b/i,
  /\bgod\s+the\s+son\b/i,
  /\bthe\s+eternal\s+son\b/i,
  /\beternally\s+begotten\s+son\b/i,
  /\bintra-?trinitarian\b/i,
  /\btriune\b/i,
  /\btri-?personal\b/i,
  /\btrinity\b/i,
  /\btrinitarian\b/i,
  /\bthree-in-one\b/i,
  /\b(the\s+)?son\s+existed\s+eternally\b/i,
  /\bone\s+divine\s+person\s+sending\s+another\b/i,
  // Self-labeling phrases the system must not emit
  /\bfrom\s+an?\s+apostolic\s+perspective\b/i,
  /\bapostolic(s)?\s+(believe|teach|hold|view)\b/i,
  /\boneness\s+(theology|perspective|view|believers)\b/i,
  /\bnon-?trinitarian\b/i,
  /\bunlike\s+trinitarians?\b/i,
  /\bin\s+our\s+tradition\b/i,
];

// deno-lint-ignore no-explicit-any
type Json = any;

/** Every string in a value, with the path to it. */
export function walkStrings(value: Json, path: string[] = []): { path: string[]; text: string }[] {
  if (typeof value === "string") return [{ path, text: value }];
  if (Array.isArray(value)) return value.flatMap((v, i) => walkStrings(v, [...path, String(i)]));
  if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => walkStrings(v, [...path, k]));
  return [];
}

export function detectDoctrinalViolations(payload: Json): { phrase: string; path: string }[] {
  const found: { phrase: string; path: string }[] = [];
  for (const { path, text } of walkStrings(payload)) {
    if (!text) continue;
    for (const re of PROHIBITED_PATTERNS) {
      const m = text.match(re);
      if (m) found.push({ phrase: m[0], path: path.join(".") });
    }
  }
  return found;
}

const CHECK_SYSTEM = `You check Bible class material for doctrine before anyone sees it. You do not improve, shorten or restyle it.

${DOCTRINAL_ENGINE}

${PROHIBITED_RULES}

ALSO A VIOLATION
- Salvation taught as belief, or a prayer, alone; or repentance, baptism in the name of Jesus Christ, or the gift of the Holy Ghost taught as unnecessary, symbolic only, or optional.
- Naming, labelling or contrasting a denomination, movement or theological tradition.
NOT A VIOLATION
Quoted scripture is never a violation: leave the words of a verse alone. Saying "the Father", "the Son of God" or "the Holy Ghost" as scripture does is not a violation. Not mentioning a doctrine is not a violation.

The material comes as numbered lines. Reply with JSON only:
- Nothing wrong: {"ok": true}
- Otherwise: {"ok": false, "fixes": [{"line": 12, "original": "the one offending sentence, copied exactly", "replacement": "the sentence put right, same voice and length", "why": "a few words"}]}
Change only what doctrine requires. Keep any [[double brackets]], and never mention the correction in the replacement.`;

export type Ask = (system: string, user: string, tier: "fast" | "deep") => Promise<string>;

export class DoctrineError extends Error {}

const setAt = (root: Json, path: string[], text: string) => {
  let o = root;
  for (const k of path.slice(0, -1)) o = o[k];
  o[path[path.length - 1]] = text;
};

/** Puts each corrected sentence where the original stands. The number of them that were found and changed. */
export function applyFixes(work: Json, lines: { path: string[]; text: string }[], fixes: Fix[]): number {
  let done = 0;
  for (const f of fixes) {
    const l = lines[f.line - 1];
    // The line number can be off by one; the sentence itself is what matters.
    const hit = l?.text.includes(f.original) ? l : lines.find((x) => x.text.includes(f.original));
    if (!hit) continue;
    hit.text = hit.text.replace(f.original, () => f.replacement);
    setAt(work, hit.path, hit.text);
    done += 1;
  }
  return done;
}

/**
 * Returns the work with every violation repaired, or throws DoctrineError.
 * The first reading uses the fast model; once anything has been found, the deep model reads until it is clean.
 */
export async function enforceDoctrine<T>(work: T, ask: Ask, rounds = 3): Promise<{ work: T; repaired: number }> {
  const out: T = structuredClone(work);
  let repaired = 0;
  let suspect = false;
  for (let round = 1; round <= rounds; round++) {
    const lines = walkStrings(out).filter((l) => l.text.trim());
    const known = detectDoctrinalViolations(out);
    const user = `${known.length ? `These phrases are in it and must go: ${[...new Set(known.map((k) => `"${k.phrase}"`))].join(", ")}\n\n` : ""}` +
      lines.map((l, i) => `[${i + 1}] ${l.text}`).join("\n\n");
    const verdict = readVerdict(await ask(CHECK_SYSTEM, user, suspect || known.length ? "deep" : "fast"));
    if (verdict.ok && !known.length) return { work: out, repaired };
    suspect = true;
    repaired += applyFixes(out, lines, verdict.fixes);
  }
  // The last round may have repaired the last thing wrong: read it once more before refusing.
  if (!detectDoctrinalViolations(out).length) {
    const lines = walkStrings(out).filter((l) => l.text.trim());
    if (readVerdict(await ask(CHECK_SYSTEM, lines.map((l, i) => `[${i + 1}] ${l.text}`).join("\n\n"), "deep")).ok) return { work: out, repaired };
  }
  throw new DoctrineError("The doctrine check could not be satisfied");
}

export interface Fix { line: number; original: string; replacement: string }
/** The last answer in a reply: a reader that thinks again gives a second one, and the second is the one it means. */
function lastAnswer(reply: string): Json {
  const t = reply.replace(/```(?:json)?/g, "");
  for (const at of [...t.matchAll(/\{\s*"ok"/g)].map((m) => m.index ?? 0).reverse()) {
    for (let end = t.lastIndexOf("}"); end > at; end = t.lastIndexOf("}", end - 1)) {
      try {
        return JSON.parse(t.slice(at, end + 1));
      } catch { /* a shorter piece may be the whole answer */ }
    }
  }
  return null;
}

/** A reply that cannot be read counts as "not cleared", never as "fine". */
export function readVerdict(reply: string): { ok: boolean; fixes: Fix[] } {
  const v = lastAnswer(reply);
  const fixes = (Array.isArray(v?.fixes) ? v.fixes : [])
    .filter((f: Json) => typeof f?.original === "string" && f.original && typeof f?.replacement === "string" && f.original !== f.replacement)
    .map((f: Json) => ({ line: Number(f.line), original: f.original, replacement: f.replacement }));
  return { ok: v?.ok === true && !fixes.length, fixes };
}

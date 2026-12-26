/**
 * THE SECOND DOCTRINE CHECK — one set of rules for everything the app writes.
 *
 * The writing prompt already carries DOCTRINAL_ENGINE. This is the pass that runs AFTER the
 * writing: a second, separate reading that repairs only the offending sentence. Sermons
 * (generate-direct) have had it from the start; full Study Engine studies did not until
 * 2026-12-26. Both read VERIFY_SYSTEM below, so a rule changed here changes for both.
 *
 * For anything that is not a sermon call checkDoctrine(). Pure: no network and no imports;
 * the caller supplies the model call.
 */

/** What counts as a violation. The Study Builder's stricter check (doctrine-gate.ts) reads the same list. */
export const PROHIBITED_RULES = `PROHIBITED LANGUAGE — a violation is any of:
- "Trinity" / "triune" / "triunity"
- "three persons" / "three divine persons"
- "God the Son" as a being distinct from Jesus
- "second person of the Trinity" / "third person of the Trinity"
- "within the Trinity" / "communion within the Trinity"
- Father, Son, Holy Ghost framed as three separate beings or persons
- Baptism in the titles Father/Son/Holy Spirit presented as valid or equivalent to Jesus Name baptism
- John 1:1 interpreted as two Gods or two persons face-to-face
- "hypostatic union" / "two natures in one person" — Chalcedonian two-natures terminology
- "the divine nature" and "the human nature" as separate subjects with separate experience, knowledge, or speech (Christ divided into two selves; two distinct WILLS — "not my will, but thine" — is legitimate dyothelitism and is NOT a violation)
- "the Son" as the grammatical SUBJECT of an act of submission — submitting, yielding, praying in Gethsemane, or otherwise subordinating a human will (e.g. "the Son yielded His human will" / "the Son submitted to the Father"). The two-wills idea is permitted; only the grammatical subject is wrong, because "the Son" as the one submitting implies two distinct persons acting on each other. The subject must be "the flesh," "His humanity," "the human will," or equivalent — never "the Son."`;

// Never rewrites the whole text. Clean → {ok:true}. Violations → a list of targeted
// single-sentence interventions applied by exact string replacement. Carries every doctrine
// rule, including the dyothelitism allowance and the subject-noun rule.
export const VERIFY_SYSTEM =
  `You are a Oneness/Apostolic Pentecostal doctrinal integrity VERIFIER. You do NOT rewrite, tighten, reformat, or "improve" the sermon. You scan it for doctrinal violations only. When you find one, you repair ONLY the single offending sentence and leave everything else exactly as written.

${PROHIBITED_RULES}

INSTRUCTIONS:
- If the manuscript contains NO prohibited language, return exactly: {"ok": true}
- If it contains one or more violations, return:
  {"ok": false, "interventions": [ { "original_sentence": "<the exact offending sentence copied VERBATIM from the manuscript, character for character>", "replacement": "<the corrected sentence, in the same voice>", "violation_type": "<short label>", "reason": "<one sentence on why it violated>" } ]}
- "original_sentence" MUST be copied verbatim from the manuscript so it can be found and replaced exactly. Do not paraphrase it, do not trim it, do not merge sentences. Include only the one offending sentence.
- Change ONLY what doctrine requires. Do not touch, rephrase, or "improve" anything that is not a violation. Preserve the preacher's wording and rhythm in your replacement — fix the theology, keep the voice.
- Return ONLY valid JSON. No markdown fences, no commentary.`;

export interface Intervention {
  original_sentence?: string;
  replacement?: string;
  violation_type?: string;
  reason?: string;
}

export function applyInterventions(
  manuscript: string,
  interventions: Intervention[],
  log = "[doctrine-check]",
): { text: string; applied: Intervention[]; failed: Array<Intervention & { match: string }> } {
  let text = manuscript;
  const applied: Intervention[] = [];
  const failed: Array<Intervention & { match: string }> = [];
  for (const iv of interventions) {
    const orig = typeof iv?.original_sentence === "string" ? iv.original_sentence : "";
    const repl = typeof iv?.replacement === "string" ? iv.replacement : "";
    if (!orig || typeof iv?.replacement !== "string") {
      failed.push({ ...iv, match: "malformed" });
      console.warn(
        `${log} intervention MALFORMED (skipped) [${iv?.violation_type ?? "?"}]: ${iv?.reason ?? ""}`,
      );
      continue;
    }
    if (text.includes(orig)) {
      // First occurrence only; never a whole-manuscript rewrite. Function form so
      // any "$" in the replacement is treated literally, not as a $-pattern.
      text = text.replace(orig, () => repl);
      applied.push(iv);
      console.log(
        `${log} applied [${iv.violation_type ?? "?"}]: ${iv.reason ?? ""}`,
      );
    } else {
      failed.push({ ...iv, match: "not_found" });
      console.warn(
        `${log} intervention FAILED to match — original sentence not found verbatim; SKIPPED (no rewrite) [${iv.violation_type ?? "?"}]: ${iv.reason ?? ""}`,
      );
    }
  }
  return { text, applied, failed };
}

// What a study needs said on top of the sermon rules. A study quotes far more scripture than a
// sermon, and it is asked to name common errors; the check must not alter the first or erase
// the second.
export const STUDY_VERIFY_SYSTEM = `${VERIFY_SYSTEM}

THIS TEXT IS A BIBLE STUDY, NOT A SERMON. Every rule above applies to it (read "sermon" and "manuscript" as "study"), with these additions:
- QUOTED SCRIPTURE IS NEVER A VIOLATION. Never alter the words of a Bible verse, even where the verse has "the Son" as its subject (for example 1 Corinthians 15:28 or John 5:19). Judge only the study's own words about the verse.
- A sentence that names an error in order to reject or warn against it must still reject it after your repair. Keep the warning and its point; change only the prohibited wording, for example "God is not three persons" becomes "God is not divided; He is one Lord". Never turn a warning into an affirmation, and never drop it.
- The text may contain HTML. Copy any tags inside "original_sentence" exactly, and keep the same tags in "replacement". Prefer a sentence that contains no tags.`;

/** The words of a value (a string, or any JSON of strings), one entry per string. */
function leaves(value: unknown): string[] {
  if (typeof value === "string") return value.trim() ? [value] : [];
  if (Array.isArray(value)) return value.flatMap(leaves);
  if (value && typeof value === "object") return Object.values(value).flatMap(leaves);
  return [];
}

function mapLeaves(value: unknown, fn: (s: string) => string): unknown {
  if (typeof value === "string") return fn(value);
  if (Array.isArray(value)) return value.map((v) => mapLeaves(v, fn));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, mapLeaves(v, fn)]));
  }
  return value;
}

const tagsOf = (s: string) => (s.match(/<[^>]*>/g) ?? []).join("");

/** The verdict, or an error: an answer that is not one of the two agreed shapes is no verdict. */
function parseVerdict(raw: string): Intervention[] {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("no verdict returned");
  const parsed = JSON.parse(raw.slice(start, end + 1)) as { ok?: boolean; interventions?: Intervention[] };
  if (parsed.ok === true) return [];
  if (!Array.isArray(parsed.interventions) || !parsed.interventions.length) throw new Error("verdict had no repairs");
  return parsed.interventions;
}

export interface DoctrineCheckOptions {
  /** Sends one prompt to the (fast) model and returns its text. */
  call: (system: string, user: string) => Promise<string>;
  /** Starts every log line, e.g. "[job-worker] study job 12: commentary". */
  log: string;
  timeoutMs?: number;
}

/**
 * Checks everything written in `value` and returns it with offending sentences repaired, in the
 * same shape. Accepts plain text, HTML, or any JSON of strings. Run it BEFORE the content is
 * saved or shown, and before correctQuotedVerses, so scripture always has the last word.
 *
 * Reads a second time when the first reading failed or a repair could not be placed. Like the
 * sermon check it never throws and never discards finished work: `checked: false` (also logged
 * as an error) means the text is only as sound as the writing prompt made it.
 */
export async function checkDoctrine<T>(
  value: T,
  { call, log, timeoutMs = 45_000 }: DoctrineCheckOptions,
): Promise<{ value: T; repaired: number; checked: boolean }> {
  let current = value;
  let repaired = 0;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const text = leaves(current).join("\n\n");
    if (!text) return { value: current, repaired, checked: true };
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const raw = await Promise.race([
        call(STUDY_VERIFY_SYSTEM, `Scan this Bible study text for doctrinal violations:\n\n${text}`),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error("timed out")), timeoutMs);
        }),
      ]);
      let unplaced = 0;
      for (const iv of parseVerdict(raw)) {
        const orig = iv?.original_sentence;
        // A repair that changes the markup could break the page, so it is not placed.
        if (typeof orig === "string" && tagsOf(orig) !== tagsOf(String(iv.replacement ?? ""))) {
          console.warn(`${log} doctrine repair changed the markup; not placed [${iv.violation_type ?? "?"}]`);
          unplaced++;
          continue;
        }
        let placed = false;
        current = mapLeaves(current, (s) => {
          if (placed || !orig || !s.includes(orig)) return s;
          const res = applyInterventions(s, [iv], `${log} doctrine check`);
          placed = res.applied.length > 0;
          return res.text;
        }) as T;
        if (placed) repaired++;
        else unplaced++;
      }
      if (!unplaced) {
        console.log(`${log} doctrine check: ${repaired ? `${repaired} sentence(s) repaired` : "clean"}`);
        return { value: current, repaired, checked: true };
      }
      console.warn(`${log} doctrine check ${attempt}: ${unplaced} repair(s) could not be placed`);
    } catch (e) {
      console.warn(`${log} doctrine check ${attempt} failed: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      clearTimeout(timer);
    }
  }
  console.error(`${log} doctrine check did not finish; the text is kept as written`);
  return { value: current, repaired, checked: false };
}

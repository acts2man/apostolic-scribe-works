// ─────────────────────────────────────────────────────────────────────────────
// Writing complexity + sermon credit prices — one table for the app and the server
//
// The Message Builder has two settings that decide what a sermon draft costs:
//
//   • Complexity (this file): which model writes the manuscript.
//       standard → claude-sonnet-5-5      high → claude-opus-5-5
//     The app never names the model; it says "Standard" and "High".
//   • Voice reference (context tier, _shared/corpus.ts): how many of the
//     preacher's own messages are read first — quick (3), standard (6), full (10).
//
// SERMON_CREDITS is the approved price list (owner, 2026-12-14; multiplied by 10
// with every other credit number on 2026-12-19). One credit covers up to $0.005
// of AI cost. Cold-run costs behind each number:
//
//                 quick           standard        full
//   standard      ~$0.19 → 40     ~$0.26 → 60     ~$0.39 → 80
//   high          ~$0.37 → 80     ~$0.51 → 110    ~$0.78 → 160
//
// The high row is measured (see corpus.ts); the standard row is the same token
// counts at Sonnet 5.5's prices ($4/MTok 1h cache write, $10/MTok output).
// The app imports this file (src/lib/sermonCredits.ts) so the cost shown before
// Generate is the same number the server will charge. Change a price HERE.
// ─────────────────────────────────────────────────────────────────────────────

export type WritingComplexity = "standard" | "high";
export type SermonContextTier = "quick" | "standard" | "full";

export const DEFAULT_COMPLEXITY: WritingComplexity = "standard";

export const WRITING_MODEL: Record<WritingComplexity, string> = {
  standard: "claude-sonnet-5-5",
  high: "claude-opus-5-5",
};

export const SERMON_CREDITS: Record<WritingComplexity, Record<SermonContextTier, number>> = {
  standard: { quick: 40, standard: 60, full: 80 },
  high: { quick: 80, standard: 110, full: 160 },
};

/** The complexity a request asked for, or the default when it named none or one we don't have. */
export function resolveComplexity(value?: string | null): WritingComplexity {
  const v = (value ?? "").trim().toLowerCase();
  return v === "high" || v === "standard" ? v : DEFAULT_COMPLEXITY;
}

/** Credits one sermon draft costs at these settings. Unknown values fall back to the defaults. */
export function sermonCredits(complexity?: string | null, tier?: string | null): number {
  const c = resolveComplexity(complexity);
  const t = (tier ?? "").trim().toLowerCase();
  const row = SERMON_CREDITS[c];
  return t in row ? row[t as SermonContextTier] : row.standard;
}

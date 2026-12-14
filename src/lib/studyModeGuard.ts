import type { StudyMode } from "@/hooks/useStudyEngine";

/**
 * STUDY MODE GUARD
 *
 * Study Engine has two families of modes:
 *   - Reference modes expect a scripture ADDRESS (book + chapter[:verse]):
 *       verse · passage · context · chain
 *   - Subject modes expect a TOPIC (a word, concept, or person):
 *       word · theme · character
 *
 * The generator now frames the input per mode (see job-worker's
 * describeStudySubject), so a verse reference typed into Theme mode, or a bare
 * concept typed into Verse mode, produces off-target output. This helper detects
 * that mismatch and suggests the family that fits. It never tries to guess
 * word-vs-theme-vs-character; that call stays with the user.
 *
 * Detection is anchored to real Bible book names so that a Word study like
 * "grace in Ephesians 2:8" is NOT mistaken for a bare reference, while
 * "Romans 1" is. It is intentionally advisory: getModeMismatch() returns a
 * suggestion, the UI shows it, and the study still runs if the user proceeds.
 */

const REFERENCE_MODES: StudyMode[] = ["verse", "passage", "context", "chain", "guided"];
const SUBJECT_MODES: StudyMode[] = ["word", "theme", "character", "word_journey"];

// Canonical 66 books plus a few common alternates. Longer/multi-word names are
// listed first so the alternation prefers them (e.g. "Song of Solomon" before
// a shorter partial match).
const BOOK_NAMES = [
  "Song of Solomon", "Song of Songs",
  "1 Samuel", "2 Samuel", "1 Kings", "2 Kings",
  "1 Chronicles", "2 Chronicles",
  "1 Corinthians", "2 Corinthians",
  "1 Thessalonians", "2 Thessalonians",
  "1 Timothy", "2 Timothy",
  "1 Peter", "2 Peter",
  "1 John", "2 John", "3 John",
  "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy",
  "Joshua", "Judges", "Ruth", "Ezra", "Nehemiah", "Esther", "Job",
  "Psalms", "Psalm", "Proverbs", "Ecclesiastes",
  "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel",
  "Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah", "Nahum",
  "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi",
  "Matthew", "Mark", "Luke", "John", "Acts", "Romans",
  "Galatians", "Ephesians", "Philippians", "Colossians",
  "Titus", "Philemon", "Hebrews", "James", "Jude", "Revelation",
];

const BOOK_ALTERNATION = BOOK_NAMES.map((b) =>
  b.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s/g, "\\s+")
).join("|");

// A reference = a book name, an optional "chapter"/"ch" word, then a chapter
// number, with an optional :verse and -range. e.g. "John 3:16", "Romans 1",
// "Romans chapter 1", "1 Peter 1:5-7".
const REF_TAIL = String.raw`\s+(?:chapters?\s+|ch\.?\s+)?\d{1,3}(?::\d{1,3})?(?:\s?[-–]\s?\d{1,3}(?::\d{1,3})?)?`;

const REFERENCE_ANYWHERE = new RegExp(String.raw`\b(?:${BOOK_ALTERNATION})${REF_TAIL}`, "i");
const REFERENCE_ONLY = new RegExp(String.raw`^(?:${BOOK_ALTERNATION})${REF_TAIL}$`, "i");

export function looksLikeReference(input: string): boolean {
  return REFERENCE_ANYWHERE.test((input ?? "").trim());
}

export function isReferenceOnly(input: string): boolean {
  return REFERENCE_ONLY.test((input ?? "").trim());
}

export interface ModeMismatch {
  message: string;
  suggestions: StudyMode[];
  // When true, the input is an essay-style instruction: the UI should offer to
  // move it into the Focus field (the direction/steering box), leaving the main
  // box for the short subject.
  useFocusField?: boolean;
}

// Every Study Engine mode expects a SHORT entry: a verse reference, a word, a
// theme, or a person's name. An essay-style instruction ("Using proper
// hermeneutical application… explore the delay of…") is not that — it belongs
// in the Message Builder. These thresholds sit well above any legitimate entry
// (the longest real ones, like "grace in Ephesians 2:8", are ~22 chars / 4
// words) so normal input never trips them.
const MAX_REASONABLE_CHARS = 110;
const MAX_REASONABLE_WORDS = 16;

export function looksLikeInstruction(input: string): boolean {
  const trimmed = (input ?? "").trim();
  const words = trimmed.split(/\s+/).filter(Boolean).length;
  return trimmed.length > MAX_REASONABLE_CHARS || words > MAX_REASONABLE_WORDS;
}

/**
 * Returns an advisory mismatch when the input doesn't fit the selected mode,
 * or null when it's fine. Conservative by design — it only fires on clear cases.
 */
export function getModeMismatch(input: string, mode: StudyMode): ModeMismatch | null {
  const trimmed = (input ?? "").trim();
  if (trimmed.length < 2) return null;

  // An essay-style instruction in any mode. The main box is for the subject;
  // a detailed direction belongs in the Focus field. Offer to move it there.
  if (looksLikeInstruction(trimmed)) {
    return {
      message:
        "This box is just for what you're studying — a verse (e.g. Hosea 1:5-7), a word, a theme, or a biblical person. Put your detailed direction in the Focus box so the study aims the way you want.",
      suggestions: [],
      useFocusField: true,
    };
  }

  // Subject modes given a bare scripture reference. We flag only when the WHOLE
  // input is a reference, so Word Study still accepts "word in Reference"
  // (e.g. "grace in Ephesians 2:8") and Theme accepts "the gospel in Romans".
  if (SUBJECT_MODES.includes(mode)) {
    if (isReferenceOnly(trimmed)) {
      return {
        message:
          "That looks like a scripture reference. For a single verse try Verse Study; for a range of verses try Passage Study.",
        suggestions: ["verse", "passage"],
      };
    }
    return null;
  }

  // Reference modes given something with no scripture reference in it at all.
  if (REFERENCE_MODES.includes(mode) && !looksLikeReference(trimmed)) {
    return {
      message:
        "That looks like a word or topic, not a scripture reference. Try Word, Theme, or Character Study instead.",
      suggestions: ["word", "theme", "character"],
    };
  }

  return null;
}

// Maps book name → color category for navigation pills (YouVersion-style).
// Colors use semantic-friendly tailwind utility palette restrained to keep theme cohesion.

export type BookCategory =
  | "torah"
  | "history"
  | "wisdom"
  | "major-prophets"
  | "minor-prophets"
  | "gospels"
  | "acts"
  | "epistles"
  | "revelation";

const TORAH = ["Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy"];
const OT_HISTORY = [
  "Joshua", "Judges", "Ruth",
  "1 Samuel", "2 Samuel", "1 Kings", "2 Kings",
  "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther",
];
const WISDOM = ["Job", "Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon"];
const MAJOR_PROPHETS = ["Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel"];
const MINOR_PROPHETS = [
  "Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah",
  "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi",
];
const GOSPELS = ["Matthew", "Mark", "Luke", "John"];
const NT_HISTORY = ["Acts"];
const EPISTLES = [
  "Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians",
  "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians",
  "1 Timothy", "2 Timothy", "Titus", "Philemon",
  "Hebrews", "James", "1 Peter", "2 Peter",
  "1 John", "2 John", "3 John", "Jude",
];
const REVELATION = ["Revelation"];

export function getCategory(book: string): BookCategory {
  if (TORAH.includes(book)) return "torah";
  if (OT_HISTORY.includes(book)) return "history";
  if (WISDOM.includes(book)) return "wisdom";
  if (MAJOR_PROPHETS.includes(book)) return "major-prophets";
  if (MINOR_PROPHETS.includes(book)) return "minor-prophets";
  if (GOSPELS.includes(book)) return "gospels";
  if (NT_HISTORY.includes(book)) return "acts";
  if (EPISTLES.includes(book)) return "epistles";
  if (REVELATION.includes(book)) return "revelation";
  return "history";
}

// Subtle, theme-friendly palette — uses muted backgrounds and strong text colors.
// Active state overrides with the gold accent.
export const CATEGORY_STYLES: Record<BookCategory, { base: string; active: string; label: string }> = {
  torah:           { base: "bg-rose-500/12 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20",       active: "bg-accent text-accent-foreground", label: "Torah" },
  history:         { base: "bg-sky-500/12 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20",            active: "bg-accent text-accent-foreground", label: "History" },
  wisdom:          { base: "bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25",    active: "bg-accent text-accent-foreground", label: "Wisdom" },
  "major-prophets":{ base: "bg-violet-500/12 text-violet-700 dark:text-violet-300 hover:bg-violet-500/20",active: "bg-accent text-accent-foreground", label: "Major Prophets" },
  "minor-prophets":{ base: "bg-teal-500/12 text-teal-700 dark:text-teal-300 hover:bg-teal-500/20",        active: "bg-accent text-accent-foreground", label: "Minor Prophets" },
  gospels:         { base: "bg-pink-500/12 text-pink-700 dark:text-pink-300 hover:bg-pink-500/20",        active: "bg-accent text-accent-foreground", label: "Gospels" },
  acts:            { base: "bg-sky-500/12 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20",            active: "bg-accent text-accent-foreground", label: "Acts" },
  epistles:        { base: "bg-orange-500/12 text-orange-700 dark:text-orange-300 hover:bg-orange-500/20",active: "bg-accent text-accent-foreground", label: "Epistles" },
  revelation:      { base: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-300 hover:bg-yellow-500/25",active: "bg-accent text-accent-foreground", label: "Revelation" },
};

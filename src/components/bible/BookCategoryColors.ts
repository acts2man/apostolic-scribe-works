// Maps book name → category, its colour family and its short code for the navigation sheet's grid.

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

/**
 * The book grid colours each book by its part of the Bible. The New Testament
 * mirrors the Old: Law / Gospels, History / Acts, Wisdom / Letters,
 * Prophets / Revelation. The colour itself is set in reader.css (`data-tone`).
 */
export type BookTone = "red" | "blue" | "amber" | "purple" | "green";
const TONE: Record<BookCategory, BookTone> = {
  torah: "red", history: "blue", wisdom: "amber", "major-prophets": "purple", "minor-prophets": "green",
  gospels: "red", acts: "blue", epistles: "amber", revelation: "purple",
};
export const toneOf = (book: string): BookTone => TONE[getCategory(book)];

/** What each colour means, for the key under the grid. */
export const TONE_KEY: { tone: BookTone; ot: string; nt: string }[] = [
  { tone: "red", ot: "Law", nt: "Gospels" },
  { tone: "blue", ot: "History", nt: "Acts" },
  { tone: "amber", ot: "Wisdom", nt: "Letters" },
  { tone: "purple", ot: "Major prophets", nt: "Revelation" },
  { tone: "green", ot: "Minor prophets", nt: "" },
];

/** The standard three-character book codes (as USFM uses them), shown on the grid. */
export const BOOK_CODE: Record<string, string> = {
  Genesis: "GEN", Exodus: "EXO", Leviticus: "LEV", Numbers: "NUM", Deuteronomy: "DEU", Joshua: "JOS", Judges: "JDG", Ruth: "RUT",
  "1 Samuel": "1SA", "2 Samuel": "2SA", "1 Kings": "1KI", "2 Kings": "2KI", "1 Chronicles": "1CH", "2 Chronicles": "2CH",
  Ezra: "EZR", Nehemiah: "NEH", Esther: "EST", Job: "JOB", Psalms: "PSA", Proverbs: "PRO", Ecclesiastes: "ECC", "Song of Solomon": "SNG",
  Isaiah: "ISA", Jeremiah: "JER", Lamentations: "LAM", Ezekiel: "EZK", Daniel: "DAN", Hosea: "HOS", Joel: "JOL", Amos: "AMO",
  Obadiah: "OBA", Jonah: "JON", Micah: "MIC", Nahum: "NAM", Habakkuk: "HAB", Zephaniah: "ZEP", Haggai: "HAG", Zechariah: "ZEC", Malachi: "MAL",
  Matthew: "MAT", Mark: "MRK", Luke: "LUK", John: "JHN", Acts: "ACT", Romans: "ROM", "1 Corinthians": "1CO", "2 Corinthians": "2CO",
  Galatians: "GAL", Ephesians: "EPH", Philippians: "PHP", Colossians: "COL", "1 Thessalonians": "1TH", "2 Thessalonians": "2TH",
  "1 Timothy": "1TI", "2 Timothy": "2TI", Titus: "TIT", Philemon: "PHM", Hebrews: "HEB", James: "JAS", "1 Peter": "1PE", "2 Peter": "2PE",
  "1 John": "1JN", "2 John": "2JN", "3 John": "3JN", Jude: "JUD", Revelation: "REV",
};

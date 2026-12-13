// Maps book name → category, and the categories → the shelves the navigation sheet shows.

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
 * The shelves the navigation sheet groups the books under, in canon order.
 * (The per-category colours that used to live here went with the old grid; the
 * sheet now draws every book the same way and lets the shelf name do the sorting.)
 */
export const BOOK_SHELVES: { label: string; categories: BookCategory[] }[] = [
  { label: "Law", categories: ["torah"] },
  { label: "History", categories: ["history"] },
  { label: "Wisdom", categories: ["wisdom"] },
  { label: "Prophets", categories: ["major-prophets", "minor-prophets"] },
  { label: "Gospels & Acts", categories: ["gospels", "acts"] },
  { label: "Letters", categories: ["epistles"] },
  { label: "Revelation", categories: ["revelation"] },
];

/**
 * A member's full name and ministerial title (profiles.display_name + profiles.ministerial_title),
 * and the name the Overview greets them by: "Pastor Johnson" with a title, "Troy" without.
 */

export const MINISTERIAL_TITLES = [
  "Pastor", "Bishop", "Apostle", "Elder", "Evangelist", "Prophet", "Prophetess",
  "Minister", "Reverend", "Overseer", "Missionary", "Deacon", "Teacher",
] as const;

const KNOWN = new Set(MINISTERIAL_TITLES.map((t) => t.toLowerCase()).concat(["rev", "rev.", "dr", "dr."]));

/** A name typed as "Pastor Johnson" before titles existed: drop the leading title word. */
export function nameWithoutTitle(fullName: string | null | undefined, title?: string | null): string {
  const words = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length > 1 && (KNOWN.has(words[0].toLowerCase()) || (title && words[0].toLowerCase() === title.trim().toLowerCase()))) words.shift();
  return words.join(" ");
}

/** "Pastor Johnson" when there is a title, else the first name. Empty when there is no name. */
export function greetingName(fullName: string | null | undefined, title: string | null | undefined): string {
  const t = (title ?? "").trim();
  const name = nameWithoutTitle(fullName, t);
  const words = name.split(/\s+/).filter(Boolean);
  if (t) return words.length ? `${t} ${words[words.length - 1]}` : t;
  return words[0] ?? "";
}

/** Whether a stored title is one of the list (else it was typed under "Other"). */
export const isListedTitle = (t: string | null | undefined) => !!t && (MINISTERIAL_TITLES as readonly string[]).includes(t);

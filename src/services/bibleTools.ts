/**
 * The Bible Reader's looked-up tools — search, cross-references, the Strong's
 * concordance — read from the reference tables through database functions
 * (migration 20261214120000_bible_reader_tools.sql). Same answer every time;
 * nothing here is generated. KJV text throughout.
 */
import { supabase } from "@/integrations/supabase/client";

export interface RefVerse { book: string; chapter: number; verse: number; text: string }
export interface Found<T> { rows: T[]; total: number }

// The functions are not in the generated types yet.
const rpc = (fn: string, args: Record<string, unknown>) => (supabase.rpc as any)(fn, args) as Promise<{ data: any[] | null; error: { message: string } | null }>;

/** Whole words or a phrase, case-insensitive, in Bible order (KJV). */
export async function searchScripture(query: string, limit = 200): Promise<Found<RefVerse>> {
  const { data, error } = await rpc("bible_search", { p_query: query, p_limit: limit });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Array<RefVerse & { total: number }>;
  return { rows: rows.map(({ total: _t, ...r }) => r), total: rows[0]?.total ?? 0 };
}

/** Where else Scripture speaks to this verse, in Bible order, each with its KJV text. */
export async function crossReferences(ref: string): Promise<RefVerse[]> {
  const { data, error } = await rpc("bible_cross_references", { p_ref: ref });
  if (error) throw new Error(error.message);
  return ((data ?? []) as Array<RefVerse & { ref: string }>).map(({ ref: _r, ...r }) => r);
}

/** How many cross-references each verse of a chapter has. */
export async function crossReferenceCounts(book: string, chapter: number): Promise<Record<number, number>> {
  const { data, error } = await rpc("bible_cross_reference_counts", { p_book: book, p_chapter: chapter });
  if (error) throw new Error(error.message);
  const out: Record<number, number> = {};
  for (const r of (data ?? []) as Array<{ verse: number; refs: number }>) out[r.verse] = Number(r.refs);
  return out;
}

export interface ConcordanceVerse extends RefVerse { matched: string[] }

/** Every verse where this Strong's number stands behind the English, with the English words it stands behind. */
export async function concordance(strongs: string, limit = 500): Promise<Found<ConcordanceVerse>> {
  const { data, error } = await rpc("bible_concordance", { p_strongs: strongs, p_limit: limit });
  if (error) throw new Error(error.message);
  const want = strongs.trim().toUpperCase();
  const rows = (data ?? []) as Array<{ book: string; chapter: number; verse: number; words: Array<{ word: string; strongs: string | null }>; total: number }>;
  return {
    total: rows[0]?.total ?? 0,
    rows: rows.map((r) => ({
      book: r.book, chapter: r.chapter, verse: r.verse,
      text: (r.words ?? []).map((w) => w.word).join(" "),
      matched: (r.words ?? [])
        .filter((w) => (w.strongs ?? "").toUpperCase().split("+").map((s) => s.trim()).includes(want))
        .map((w) => w.word.replace(/[^\p{L}'’-]/gu, "")),
    })),
  };
}

/** KJV text for a set of "Book ch:v" references (the saved list shows the words, not just the place). */
export async function versesText(refs: string[]): Promise<Record<string, string>> {
  if (refs.length === 0) return {};
  const { data, error } = await supabase.from("verses").select("id, text_kjv").in("id", refs.slice(0, 500));
  if (error) throw new Error(error.message);
  const out: Record<string, string> = {};
  for (const r of (data ?? []) as Array<{ id: string; text_kjv: string }>) out[r.id] = r.text_kjv;
  return out;
}

export const refOf = (v: { book: string; chapter: number; verse: number }) => `${v.book} ${v.chapter}:${v.verse}`;

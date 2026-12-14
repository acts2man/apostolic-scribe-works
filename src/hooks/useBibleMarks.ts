import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export const HIGHLIGHT_COLORS = ["gold", "green", "blue", "rose", "violet"] as const;
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number];

export interface SavedMark { book: string; chapter: number; verse: number; color?: HighlightColor; created_at: string }

// Not in the generated types yet. Every query below is owner-filtered explicitly;
// RLS (owner-only, migration 20261214120000) is the backstop, not the scope.
const table = (name: "bible_highlights" | "bible_bookmarks") => supabase.from(name as any) as any;

/**
 * Your highlights and bookmarks: the ones in the open chapter (to draw them), and
 * the calls that change them. Changes show at once and roll back if the save fails.
 */
export function useBibleMarks(book: string, chapter: number) {
  const { user } = useAuth();
  const userId = user?.id;
  const [highlights, setHighlights] = useState<Record<number, HighlightColor>>({});
  const [bookmarks, setBookmarks] = useState<Set<number>>(new Set());

  useEffect(() => {
    setHighlights({}); setBookmarks(new Set());
    if (!userId) return;
    let live = true;
    void (async () => {
      const [h, b] = await Promise.all([
        table("bible_highlights").select("verse, color").eq("user_id", userId).eq("book", book).eq("chapter", chapter),
        table("bible_bookmarks").select("verse").eq("user_id", userId).eq("book", book).eq("chapter", chapter),
      ]);
      if (!live) return;
      const hl: Record<number, HighlightColor> = {};
      for (const r of (h.data ?? []) as Array<{ verse: number; color: HighlightColor }>) hl[r.verse] = r.color;
      setHighlights(hl);
      setBookmarks(new Set(((b.data ?? []) as Array<{ verse: number }>).map((r) => r.verse)));
    })();
    return () => { live = false; };
  }, [userId, book, chapter]);

  const needSignIn = () => { toast.info("Sign in to keep highlights and bookmarks"); return false; };

  /** Colour a verse, or clear it with null. */
  const setHighlight = useCallback(async (verse: number, color: HighlightColor | null) => {
    if (!userId) return needSignIn();
    const before = highlights[verse];
    setHighlights((p) => { const n = { ...p }; if (color) n[verse] = color; else delete n[verse]; return n; });
    const { error } = color
      ? await table("bible_highlights").upsert({ user_id: userId, book, chapter, verse, color }, { onConflict: "user_id,book,chapter,verse" })
      : await table("bible_highlights").delete().eq("user_id", userId).eq("book", book).eq("chapter", chapter).eq("verse", verse);
    if (error) {
      setHighlights((p) => { const n = { ...p }; if (before) n[verse] = before; else delete n[verse]; return n; });
      toast.error("Could not save the highlight");
      return false;
    }
    return true;
  }, [userId, book, chapter, highlights]);

  const toggleBookmark = useCallback(async (verse: number) => {
    if (!userId) return needSignIn();
    const had = bookmarks.has(verse);
    setBookmarks((p) => { const n = new Set(p); if (had) n.delete(verse); else n.add(verse); return n; });
    const { error } = had
      ? await table("bible_bookmarks").delete().eq("user_id", userId).eq("book", book).eq("chapter", chapter).eq("verse", verse)
      : await table("bible_bookmarks").insert({ user_id: userId, book, chapter, verse });
    if (error) {
      setBookmarks((p) => { const n = new Set(p); if (had) n.add(verse); else n.delete(verse); return n; });
      toast.error("Could not save the bookmark");
      return false;
    }
    toast.success(had ? "Bookmark removed" : "Bookmarked");
    return true;
  }, [userId, book, chapter, bookmarks]);

  return { signedIn: !!userId, highlights, bookmarks, setHighlight, toggleBookmark };
}

/** Everything you have kept, across the whole Bible, newest first — for the Saved sheet. */
export async function loadSaved(userId: string | undefined): Promise<{ bookmarks: SavedMark[]; highlights: SavedMark[] }> {
  if (!userId) return { bookmarks: [], highlights: [] };
  const [b, h] = await Promise.all([
    table("bible_bookmarks").select("book, chapter, verse, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(300),
    table("bible_highlights").select("book, chapter, verse, color, created_at").eq("user_id", userId).order("updated_at", { ascending: false }).limit(300),
  ]);
  if (b.error || h.error) throw new Error((b.error ?? h.error).message);
  return { bookmarks: (b.data ?? []) as SavedMark[], highlights: (h.data ?? []) as SavedMark[] };
}

/** Remove one saved mark anywhere in the Bible (from the Saved sheet). */
export async function removeSaved(userId: string, kind: "bookmarks" | "highlights", m: { book: string; chapter: number; verse: number }) {
  const { error } = await table(kind === "bookmarks" ? "bible_bookmarks" : "bible_highlights")
    .delete().eq("user_id", userId).eq("book", m.book).eq("chapter", m.chapter).eq("verse", m.verse);
  if (error) throw new Error(error.message);
}

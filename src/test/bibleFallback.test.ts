import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const rows = vi.hoisted(() => ({ value: [] as unknown[], error: null as unknown }));
vi.mock("@/integrations/supabase/client", () => {
  const chain: Record<string, unknown> = {};
  for (const k of ["select", "eq"]) chain[k] = () => chain;
  chain.order = () => Promise.resolve({ data: rows.value, error: rows.error });
  return { supabase: { from: () => chain } };
});

import { fetchChapter } from "@/services/bibleApi";
import { parseReference } from "@/hooks/useInterlinear";

describe("the King James when bible-api.com fails", () => {
  beforeEach(() => { rows.value = [{ verse: 1, text_kjv: "one" }, { verse: 1, text_kjv: "one" }, { verse: 2, text_kjv: "two" }]; rows.error = null; });
  afterEach(() => vi.unstubAllGlobals());

  it("reads the chapter from our own table, each verse once", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const c = await fetchChapter("Jude", 1, "kjv");
    expect(c.verses.map((v) => v.text)).toEqual(["one", "two"]);
  });

  it("does so when the service is rate limiting, without a second try", async () => {
    const f = vi.fn().mockResolvedValue(new Response("", { status: 429 }));
    vi.stubGlobal("fetch", f);
    expect((await fetchChapter("Philemon", 1, "kjv")).verses).toHaveLength(2);
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("never passes the King James off as another translation", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 503 })));
    await expect(fetchChapter("Jude", 1, "asv")).rejects.toThrow(/unavailable/);
  });

  it("still reports an error when neither source answers, and does not remember it", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    rows.value = []; rows.error = { message: "down" };
    await expect(fetchChapter("Titus", 1, "kjv")).rejects.toThrow();
    rows.error = null; rows.value = [{ verse: 1, text_kjv: "back" }];
    expect((await fetchChapter("Titus", 1, "kjv")).verses[0].text).toBe("back");
  });
});

describe("a typed reference becomes the id the tables use", () => {
  it.each([
    ["Romans 1:16", "Romans 1:16"], ["Romans_1_16", "Romans 1:16"], ["1 John 3:16", "1 John 3:16"],
    ["1John 3:16", "1 John 3:16"], ["Song of Solomon 2:1", "Song of Solomon 2:1"], ["Psalm 23:1", "Psalms 23:1"],
  ])("%s", (typed, id) => expect(parseReference(typed)?.id).toBe(id));
  it("refuses what is not a verse", () => expect(parseReference("Romans")).toBeNull());
});

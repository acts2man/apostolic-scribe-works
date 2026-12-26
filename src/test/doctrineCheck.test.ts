import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkDoctrine, STUDY_VERIFY_SYSTEM, VERIFY_SYSTEM } from "../../supabase/functions/_shared/doctrine-check";
import worker from "../../supabase/functions/job-worker/index.ts?raw";
import direct from "../../supabase/functions/generate-direct/index.ts?raw";

const bad = "God the Son came down.";
const good = "God Himself came down in flesh.";
const repair = (original_sentence = bad, replacement = good) =>
  JSON.stringify({ ok: false, interventions: [{ original_sentence, replacement, violation_type: "t", reason: "r" }] });
const run = <T,>(value: T, ...answers: Array<string | Error>) => {
  const call = vi.fn(async () => {
    const a = answers.shift();
    if (a === undefined) throw new Error("unexpected call");
    if (a instanceof Error) throw a;
    return a;
  });
  return checkDoctrine(value, { call, log: "test" }).then((r) => ({ ...r, calls: call.mock.calls.length }));
};

beforeEach(() => { for (const m of ["log", "warn", "error"] as const) vi.spyOn(console, m).mockImplementation(() => {}); });
afterEach(() => vi.restoreAllMocks());

describe("the second doctrine check on a study", () => {
  it("leaves a clean study exactly as written", async () => {
    const v = { text: "One Lord.\n\nOne faith." };
    expect(await run(v, '{"ok": true}')).toEqual({ value: v, repaired: 0, checked: true, calls: 1 });
  });
  it("repairs only the offending sentence, in text, HTML and nested JSON", async () => {
    expect((await run({ text: `Before. ${bad} After.` }, repair())).value).toEqual({ text: `Before. ${good} After.` });
    expect((await run({ html: `<p class='x'>${bad}</p>` }, "```json\n" + repair() + "\n```")).value).toEqual({ html: `<p class='x'>${good}</p>` });
    expect((await run({ title: "T", n: 2, list: ["a", bad] }, repair())).value).toEqual({ title: "T", n: 2, list: ["a", good] });
  });
  it("treats $ in a repair as plain text", async () => {
    expect((await run(bad, repair(bad, "Paid $& in full."))).value).toBe("Paid $& in full.");
  });
  it("reads again when the first reading fails or a repair cannot be placed", async () => {
    expect(await run(bad, new Error("529"), repair())).toMatchObject({ value: good, checked: true, calls: 2 });
    expect(await run(bad, repair("Not in the text."), repair())).toMatchObject({ value: good, repaired: 1, checked: true, calls: 2 });
  });
  it("never places a repair that changes the markup", async () => {
    const html = `<p>${bad}</p>`;
    const r = repair(`<p>${bad}</p>`, good);
    expect(await run({ html }, r, r)).toMatchObject({ value: { html }, checked: false });
  });
  it("keeps the study and says it was not checked when both readings fail", async () => {
    expect(await run(bad, "I cannot do that", '{"ok": false}')).toMatchObject({ value: bad, checked: false, calls: 2 });
  });
  it("gives up on a reading that never answers", async () => {
    const r = await checkDoctrine(bad, { call: () => new Promise(() => {}), log: "test", timeoutMs: 5 });
    expect(r).toMatchObject({ value: bad, checked: false });
  });
});

describe("where the check runs", () => {
  it("holds studies to the sermon rules", () => {
    expect(STUDY_VERIFY_SYSTEM.startsWith(VERIFY_SYSTEM)).toBe(true);
    expect(direct).toContain('from "../_shared/doctrine-check.ts"');
    expect(direct).not.toContain("const VERIFY_SYSTEM");
  });
  it("checks the analysis and both kinds of tab, and puts the KJV back last", () => {
    expect(worker.match(/await secondCheck\(/g)).toHaveLength(3);
    const html = worker.indexOf("secondCheck(tab.section, { html");
    expect(html).toBeGreaterThan(0);
    expect(worker.indexOf("correctQuotedVerses(supabase, content.html)")).toBeGreaterThan(html);
  });
});

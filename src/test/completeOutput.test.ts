import { describe, expect, it } from "vitest";
import { wholeHtml, wholeText } from "../../supabase/functions/_shared/complete-output";
import worker from "../../supabase/functions/job-worker/index.ts?raw";

const card = (n: number) => `<div class='ref-card'><h3 class='verse'>John 3:${n}</h3><p class='text'>Text ${n}.</p></div>`;

describe("a study section that ran out of room", () => {
  it("leaves finished HTML as it is", () => {
    const html = `${card(1)}\n${card(2)}`;
    expect(wholeHtml(html)).toBe(html);
  });
  it("drops the card that was cut off, wherever the cut falls", () => {
    for (const tail of ["<div class='ref-card'><h3 class='verse'>Jo", "<div class='ref-card'><p class='", "<div class='ref-card'><h3>x</h3><p class='text'>For God so"]) {
      expect(wholeHtml(`${card(1)}\n${card(2)}\n${tail}`)).toBe(`${card(1)}\n${card(2)}`);
    }
  });
  it("keeps the whole verses inside an unfinished chain and closes it", () => {
    const v = "<div class='chain-verse'><h4>Isaiah 43:11</h4><p>One.</p></div>";
    expect(wholeHtml(`<div class='chain'><h2>Saviour</h2>${v}<div class='chain-verse'><h4>Hosea`)).toBe(`<div class='chain'><h2>Saviour</h2>${v}</div>`);
  });
  it("returns nothing when no card was finished", () => {
    expect(wholeHtml("<div class='chain'><h2>Grace</h2><div class='chain-verse'><h4>Rom")).toBe("");
    expect(wholeHtml("")).toBe("");
  });
  it("ends prose on a finished sentence and drops a bare heading", () => {
    expect(wholeText("# A\n\nOne is so. Two is \"so.\" Three is")).toBe("# A\n\nOne is so. Two is \"so.\"");
    expect(wholeText("One is so.\n\n## Next Part\n\nAnd the")).toBe("One is so.");
    expect(wholeText("no end here")).toBe("");
  });
  it("the study worker checks why the model stopped before saving a tab", () => {
    const tab = worker.slice(worker.indexOf("STEP 3 — Generate all tabs"), worker.indexOf("SERMON JOB PROCESSOR"));
    expect(tab).toContain('stop_reason === "max_tokens"');
    expect(tab).not.toMatch(/await callClaude\(/);
  });
});

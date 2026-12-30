import { describe, expect, it } from "vitest";
import {
  applyEmphasis, carryEmphasis, inlineMarks, linesForEmphasis, removeEmphasis, unstyledLines, type EmphasisMark,
} from "@/lib/emphasis";
import { messageHtml } from "@/lib/manuscriptDoc";
import { sectionsFromHTML, sectionsToHTML } from "@/lib/manuscriptHtml";
import { chunksOf, promptFor, readMarks, type Mark } from "../../supabase/functions/apply-emphasis/marks";

const words = (html: string) => new DOMParser().parseFromString(html, "text/html").body.textContent;
const mark = (html: string, ...marks: Array<[number, "b" | "h" | "i", string]>) =>
  applyEmphasis(html, linesForEmphasis(html), marks.map(([line, kind, text]): EmphasisMark => ({ line, kind, text })));

describe("his bold and highlight", () => {
  it("marks words on the page and changes none of them", () => {
    const html = "<h3>Point one</h3><p>She doesn’t say that what is lost doesn’t matter.</p><p>First line<br>The blood still works &amp; it works now</p>";
    expect(linesForEmphasis(html)).toEqual(["She doesn’t say that what is lost doesn’t matter.", "First line", "The blood still works & it works now"]);
    const out = mark(html, [0, "b", "what is lost doesn't matter"], [2, "h", "works & it works now"], [1, "i", "*"]);
    expect(out).toBe("<h3>Point one</h3><p>She doesn’t say that <strong>what is lost doesn’t matter</strong>.</p><p><em>First line</em><br>The blood still <strong><mark>works &amp; it works now</mark></strong></p>");
    expect(words(out)).toBe(words(html));
  });

  it("ignores marks whose words are not there, or are only part of a word", () => {
    const html = "<p>He is graceful in all things</p>";
    expect(mark(html, [0, "b", "grace"], [0, "b", "mercy"], [7, "b", "He"], [0, "b", " "])).toBe(html);
  });

  it("marks a repeated word in turn", () => {
    expect(mark("<p>same issue, same problem</p>", [0, "b", "same"], [0, "b", "same"]))
      .toBe("<p><strong>same</strong> issue, <strong>same</strong> problem</p>");
  });

  it("keeps the highlight rare", () => {
    const html = "<p>One line that lands on a word here.</p><p>Two words here.</p>";
    const out = mark(html, [0, "h", "line that lands on a word here"], [1, "h", "words here"]);
    expect(out.match(/<mark>/g)).toHaveLength(1);
    expect(out).toContain("<strong>words here</strong>");
  });

  it("joins words that already carry their own formatting", () => {
    const html = "<p>the <em>blood</em> of Jesus</p>";
    const out = mark(html, [0, "b", "blood of Jesus"]);
    expect(out).toBe("<p>the <strong><em>blood</em></strong><strong> of Jesus</strong></p>");
    expect(removeEmphasis(out, html)).toBe(html);
  });

  it("comes off again: untouched lines exactly as they were, new lines plain", () => {
    const before = "<p>My <strong>own</strong> bold stays</p><p>Second line</p>";
    const styled = mark(before, [0, "h", "bold stays"], [1, "b", "Second"]);
    expect(removeEmphasis(styled, before)).toBe(before);
    const edited = styled.replace("line</p>", "line, longer</p>");
    expect(unstyledLines(edited, before)).toEqual(["Second line, longer"]);
    expect(removeEmphasis(edited, before)).toBe("<p>My <strong>own</strong> bold stays</p><p>Second line, longer</p>");
  });

  it("leaves alone a line he rewrote while the marks were being chosen", () => {
    const sent = linesForEmphasis("<p>Old words</p><p>Kept line</p>");
    const now = "<p>Old words, rewritten</p><p>Kept line</p>";
    expect(applyEmphasis(now, sent, [{ line: 0, kind: "b", text: "Old" }, { line: 1, kind: "b", text: "Kept" }]))
      .toBe("<p>Old words, rewritten</p><p><strong>Kept</strong> line</p>");
  });

  it("stays on the unchanged lines when a section is reworded", () => {
    expect(carryEmphasis("<p>Keep <strong>this</strong></p><p>Lose <mark>that</mark></p>", "<p>Keep this</p><p>Something new</p>"))
      .toBe("<p>Keep <strong>this</strong></p><p>Something new</p>");
  });

  it("copies with a highlight Word understands", () => {
    const html = inlineMarks(messageHtml("A & B", "", [{ label: "Opening", html: "<p><strong><mark>Yes</mark></strong></p>" }]));
    expect(html).toContain("<h1>A &amp; B</h1><h2>Opening</h2>");
    expect(html).toMatch(/<strong><span style="background-color:#ffff00[^"]*">Yes<\/span><\/strong>/);
  });

  it("goes through the Preach editor and back with every line in place", () => {
    const section = { id: "opening", label: "Opening", icon: "", visible: true, content: "It is written\n\nNext",
      contentHtml: "<p>It is <em>written</em></p><p><strong><mark>Next</mark></strong></p>", emphasis: { before: "<p>It is written</p><p>Next</p>" } };
    const s = sectionsFromHTML(sectionsToHTML([section], "Title", ""), [section], "Title", "")!.newSections[0];
    expect(s.contentHtml).toBe(section.contentHtml);
    expect(s.emphasis).toEqual(section.emphasis);
  });
});

describe("reading the marks", () => {
  const sections = [
    { id: "a", label: "Opening", lines: ["one two", "three"] },
    { id: "b", label: "Altar call", lines: Array.from({ length: 30 }, () => "word ".repeat(100).trim()) },
  ];
  it("numbers lines across sections and puts marks back where they came from", () => {
    const chunks = chunksOf(sections);
    expect(chunks.flat()).toHaveLength(32);
    expect(promptFor(chunks[0], sections)).toBe("[Opening]\n1| one two\n2| three");
    const into: Mark[][] = [[], []];
    expect(readMarks("Here you go:\n2|b|three\n99|b|x\n1|z|one\n 1 | h | one two ", chunks[0], into)).toBe(2);
    expect(into[0]).toEqual([{ line: 1, kind: "b", text: "three" }, { line: 0, kind: "h", text: "one two" }]);
    readMarks("3|i|*", chunks[1], into);
    expect(into[1]).toEqual([{ line: 0, kind: "i", text: "*" }]);
  });
});

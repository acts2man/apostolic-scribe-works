import { readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { sampleStudies } from "@/demo/sampleStudies";
import type { BibleLesson, BibleStudy } from "@/hooks/useBibleStudies";
import { fileName, hasWords, manuscriptText, messageHtml, readManuscript } from "@/lib/manuscriptDoc";
import { drawManuscript, rightToLeft } from "@/lib/manuscriptPdf";
import { wordParts } from "@/lib/manuscriptWord";
import { papersHtml } from "@/lib/studyWord";

const load = async (url: string) => readFileSync(resolve("src/assets/fonts", basename(url.split("?")[0]))).toString("base64");
const words = (html: string) => (new DOMParser().parseFromString(html, "text/html").body.textContent ?? "").replace(/\s/g, "");
const html = messageHtml("The Blood & <Water>", "It still works", [{ label: "Opening", html:
  "<p>Plain <strong>bold <mark>both</mark></strong> <em>slanted</em> <u>under</u><br>second line</p><p></p><p style=\"text-align: center\"><mark data-color=\"#a0c4ff\" style=\"background-color: #a0c4ff\">blue</mark></p>"
  + "<ul><li><p>one</p><ol><li><p>inner</p></li></ol></li></ul><ol start=\"4\"><li><p>four</p><p>more of four</p></li></ol><ol><li><p>again</p></li></ol><blockquote><p>It is written</p></blockquote><hr>" }]);
const doc = (h: string) => new DOMParser().parseFromString(wordParts("T", readManuscript(h))["word/document.xml"], "text/xml");

describe("a message leaving the app", () => {
  it("reads the words, the marks and the lists as they are on the page", () => {
    const b = readManuscript(html);
    expect(b.map((x) => x.kind)).toEqual(["h1", "quote", "rule", "h2", "p", "p", "p", "p", "p", "p", "p", "p", "quote", "rule"]);
    expect(b[4].runs).toEqual([
      { text: "Plain " }, { text: "bold ", bold: true }, { text: "both", bold: true, highlight: "yellow" }, { text: " " },
      { text: "slanted", italic: true }, { text: " " }, { text: "under", underline: true }, { text: "\n" }, { text: "second line" }]);
    expect(b[6]).toMatchObject({ align: "center", runs: [{ text: "blue", highlight: "a0c4ff" }] });
    expect(b.filter((x) => x.list).map((x) => [x.list!.marker, x.list!.level])).toEqual([["•", 0], ["1.", 1], ["4.", 0], [undefined, 0], ["1.", 0]]);
    expect(manuscriptText(b)).toContain("OPENING\n\nPlain bold both slanted under\nsecond line");
  });

  it("writes a Word file with every word, real bold and real highlighting", () => {
    const xml = doc(html), t = (el: Element) => Array.from(el.getElementsByTagName("w:t")).map((x) => x.textContent).join("");
    expect(xml.getElementsByTagName("parsererror")).toHaveLength(0);
    expect(t(xml.documentElement).replace(/\s/g, "")).toBe(words(html));
    const runs = Array.from(xml.getElementsByTagName("w:r"));
    const lit = runs.filter((r) => r.getElementsByTagName("w:highlight").length);
    expect(lit.map(t)).toEqual(["both"]);
    expect(lit[0].getElementsByTagName("w:b")).toHaveLength(1);
    // Three lists, three numbers, and the one that starts at 4 does.
    const numbering = wordParts("T", readManuscript(html))["word/numbering.xml"];
    expect(numbering.match(/<w:num /g)).toHaveLength(4);
    expect(numbering).toContain('<w:startOverride w:val="4"/>');
  });

  it("draws the PDF, Hebrew and Greek included, and says which characters it could not", async () => {
    const long = messageHtml("Long", "", [{ label: "One", html: "<p>The <strong>blood</strong> still works. </p>".repeat(1) + `<p>${"The blood <mark>still</mark> works. ".repeat(900)}</p><p>שלום עולם ἀγάπη → “x” ✝</p>` }]);
    const { pdf, missing } = await drawManuscript("Long", readManuscript(long), load);
    expect(pdf.getNumberOfPages()).toBeGreaterThan(4);
    expect(missing).toEqual(["✝"]);
    expect(rightToLeft("שלום עולם")).toBe("םלוע םולש");
  });

  it("names files plainly and knows an empty page", () => {
    expect(fileName('Faith: "Now" / Then?', "pdf")).toBe("Faith Now Then.pdf");
    expect(fileName("...", "docx")).toBe("Message.docx");
    expect(hasWords(readManuscript("<h1>Title</h1><h2>Opening</h2><p></p>"))).toBe(false);
  });

  it("makes a Word handout with blanks and a guide with the answers", () => {
    const { bible_studies, bible_study_lessons } = sampleStudies();
    const study = { ...bible_studies[0], show_blanks: true } as unknown as BibleStudy;
    const lessons = bible_study_lessons.filter((l) => l.study_id === study.id) as unknown as BibleLesson[];
    const student = papersHtml(study, lessons, [lessons[0]], ["student"]), both = papersHtml(study, lessons, [lessons[0]], ["teacher", "student"]);
    expect(student).toContain("__________");
    expect(student).toContain("Made with MinistryOS");
    expect(both).toMatch(/<strong><u>/);
    expect(both + student).not.toMatch(/\[\[|undefined|null/);
    expect(doc(both).getElementsByTagName("parsererror")).toHaveLength(0);
    expect(doc(both).getElementsByTagName("w:pageBreakBefore")).toHaveLength(1);
    expect(() => papersHtml(study, lessons, [], ["student"])).toThrow(/nothing written/i);
  });
});

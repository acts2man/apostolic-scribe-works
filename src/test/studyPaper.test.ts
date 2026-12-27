import { readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { sampleStudies } from "@/demo/sampleStudies";
import type { BibleLesson, BibleStudy } from "@/hooks/useBibleStudies";
import { drawPapers, paperFileName } from "@/lib/studyPaper";

const load = async (url: string) => readFileSync(resolve("src/assets/fonts", basename(url.split("?")[0]))).toString("base64");
const { bible_studies, bible_study_lessons } = sampleStudies();
const study = bible_studies[0] as unknown as BibleStudy;
const lessons = bible_study_lessons.filter((l) => l.study_id === study.id) as unknown as BibleLesson[];
const written = lessons.filter((l) => l.content);

describe("the printed papers", () => {
  it("draws both papers for every written week, the handout on one sheet", async () => {
    const { pdf, pages } = await drawPapers(study, lessons, written, ["teacher", "student"], load);
    expect(pages).toHaveLength(written.length * 2);
    expect(pages[1]).toBeLessThanOrEqual(2);
    expect(pages[3]).toBeLessThanOrEqual(2);
    expect(pdf.getNumberOfPages()).toBe(pages.reduce((a, b) => a + b, 0));
  });

  it("keeps a very long handout to front and back", async () => {
    const c = structuredClone(written[0].content!);
    c.sections = [...c.sections, ...c.sections];
    c.questions = [...c.questions, ...c.questions];
    const { pages } = await drawPapers({ ...study, audience: "children" }, lessons, [{ ...written[0], content: c }], ["student"], load);
    expect(pages[0]).toBeLessThanOrEqual(2);
  });

  it("refuses to print a week that is not written, and names the file plainly", async () => {
    await expect(drawPapers(study, lessons, [lessons[2]], ["student"], load)).rejects.toThrow(/nothing written/i);
    expect(paperFileName(study, lessons, [lessons[1]], ["student"])).toBe("Ruth The God Who Brings You Home - Week 2 - Student handout.pdf");
  });
});

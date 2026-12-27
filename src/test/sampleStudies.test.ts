import { readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { loadSample, SAMPLE_STUDIES } from "@/data/sampleStudies";
import { findRef } from "@/lib/scriptureRef";
import { AUDIENCES, CLASS_MINUTES, countBlanks, FLOW_LABEL, STARTS } from "@/lib/studyLesson";
import { drawPapers } from "@/lib/studyPaper";

const load = async (url: string) => readFileSync(resolve("src/assets/fonts", basename(url.split("?")[0]))).toString("base64");

describe("the sample studies", () => {
  it.each(SAMPLE_STUDIES)("$slug opens, prints and can be copied", async (s) => {
    const { study, lessons } = (await loadSample(s.slug))!;
    expect(lessons).toHaveLength(s.lessons);
    // Every choice "Make one like this" fills in is one the setup page offers.
    expect(STARTS.some((x) => x.id === s.start_kind) && FLOW_LABEL.some((x) => x.id === s.flow)).toBe(true);
    expect(AUDIENCES).toContain(s.audience);
    expect(CLASS_MINUTES).toContain(s.minutes);
    for (const l of lessons) {
      expect(findRef(l.scripture)).toBeTruthy();
      expect(l.content!.sections.flatMap((x) => x.points).reduce((n, p) => n + countBlanks(p), 0)).toBeGreaterThan(3);
    }
    const { pages } = await drawPapers(study, lessons, lessons, ["teacher", "student"], load);
    expect(pages).toHaveLength(lessons.length * 2);
    lessons.forEach((_, i) => expect(pages[i * 2 + 1]).toBeLessThanOrEqual(2));
  });

  it("carries nothing from the accounts that made them, and none of the words the app never uses", async () => {
    const text = JSON.stringify(await Promise.all(SAMPLE_STUDIES.map((s) => loadSample(s.slug))));
    expect(text).not.toMatch(/Study Test|Grace Community|[0-9a-f]{8}-[0-9a-f]{4}-/);
    expect(text).not.toMatch(/\bAI\b|Pentecostal|Oneness|Apostolic|Trinit|God the Son|three persons/);
    expect(await loadSample("nothing-here")).toBeNull();
  });
});

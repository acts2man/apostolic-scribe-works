import { describe, it, expect } from "vitest";
import { TOURS, stepsForPlan, type TourPlan } from "@/components/tour/tours";
import { intentsFor } from "@/components/onboarding/OnboardingIntent";
import { primaryRole } from "@/components/onboarding/OnboardingRole";

const FREE: TourPlan = { study: false, preach: false, victory: false };
const BELIEVER: TourPlan = { study: true, preach: false, victory: false };
const BELIEVER_VICTORY: TourPlan = { study: true, preach: false, victory: true };
const MINISTER: TourPlan = { study: true, preach: true, victory: true };

const words = (id: string, p: TourPlan) => {
  const def = TOURS.find((t) => t.id === id)!;
  if (def.when && !def.when(p)) return "";
  return stepsForPlan(def, p).map((s) => `${s.title} ${s.body}`).join(" ");
};
const PREACHING = /preach|message builder|sermon|voice report|your message/i;

describe("tours follow the plan (owner, 2026-12-20)", () => {
  it("a Believer hears nothing about preaching or Walk in Victory", () => {
    for (const t of TOURS) {
      const w = words(t.id, BELIEVER);
      expect(PREACHING.test(w), `${t.id}: ${w}`).toBe(false);
      expect(/walk in victory|keep your walk/i.test(w), `${t.id}: ${w}`).toBe(false);
    }
  });

  it("Believer with Walk in Victory hears about Walk, never about preaching", () => {
    const all = TOURS.map((t) => words(t.id, BELIEVER_VICTORY)).join(" ");
    expect(PREACHING.test(all)).toBe(false);
    expect(words("overview", BELIEVER_VICTORY)).toMatch(/walk/i);
    expect(words("victory", BELIEVER_VICTORY)).not.toBe("");
  });

  it("Free hears nothing about the Study Engine or the study assistant", () => {
    const all = TOURS.map((t) => words(t.id, FREE)).join(" ");
    expect(/study engine|study assistant|new study/i.test(all), all).toBe(false);
  });

  it("Minister hears about all of it", () => {
    const w = words("overview", MINISTER);
    expect(w).toMatch(/Preach/);
    expect(w).toMatch(/Walk in Victory/);
    expect(words("builder", MINISTER)).not.toBe("");
  });

  it("setup offers only what the plan opens", () => {
    const v = (m: boolean, p: TourPlan) => intentsFor(m, p).map((i) => i.value);
    expect(v(true, BELIEVER)).not.toContain("sermons");
    expect(v(true, BELIEVER)).not.toContain("victory");
    expect(v(false, MINISTER)).not.toContain("sermons");
    expect(v(true, MINISTER)).toContain("sermons");
    expect(v(false, FREE)).toEqual(["read", "explore"]);
  });

  it("several answers keep the first in the list's order as the role", () => {
    expect(primaryRole(["believer", "minister"])).toBe("minister");
    expect(primaryRole(["believer", "teacher"])).toBe("teacher");
    expect(primaryRole([])).toBe("");
  });
});

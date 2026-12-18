import { describe, expect, it } from "vitest";
import { buildWalk, dayVerdicts, daysAway, focusGate, readGates, strengthWorks, weekRecap, weeklyHeld } from "@/lib/victoryWalk";
import { toWatch, type Watch } from "@/lib/victoryWall";

const day = (watch_date: string, gates: Record<string, unknown>, extra: Record<string, unknown> = {}): Watch =>
  toWatch({ watch_date, gates, sealed_at: `${watch_date}T22:00:00Z`, marks: [], ...extra });
const all = (v: string) => ({ eyes: { v }, ears: { v }, mouth: { v }, mind: { v }, company: { v } });

describe("Walk in Victory: the wall", () => {
  it("lays a brick for every gate held, and counts only checked-in days", () => {
    const w = buildWalk([day("2026-12-10", all("held")), toWatch({ watch_date: "2026-12-11", gates: all("held"), sealed_at: null })], "2026-12-11");
    expect(w.bricks).toBe(5);
    expect(w.daysKept).toBe(1);
    expect(w.standing).toBe(5);
  });

  it("a slip cracks the gate; three held days mend it; a new slip restarts the count", () => {
    const g = (v: string) => ({ ...all("held"), mouth: { v } });
    let walk = buildWalk([day("2026-12-01", g("slip")), day("2026-12-02", g("held")), day("2026-12-03", g("held"))], "2026-12-03");
    let mouth = walk.gates.find((x) => x.key === "mouth")!;
    expect(mouth.state).toBe("cracked");
    expect(mouth.mend).toBe(2);
    walk = buildWalk([day("2026-12-01", g("slip")), day("2026-12-02", g("held")), day("2026-12-03", g("slip")), day("2026-12-04", g("held"))], "2026-12-04");
    mouth = walk.gates.find((x) => x.key === "mouth")!;
    expect(mouth.mend).toBe(1);
    walk = buildWalk([day("2026-12-01", g("slip")), day("2026-12-02", g("held")), day("2026-12-03", g("held")), day("2026-12-04", g("held"))], "2026-12-04");
    mouth = walk.gates.find((x) => x.key === "mouth")!;
    expect(mouth.state).toBe("standing");
    expect(mouth.bricks).toBe(3);
    expect(focusGate(buildWalk([day("2026-12-01", g("slip"))], "2026-12-01"), "2026-12-01").key).toBe("mouth");
  });

  it("not tested and missed days take nothing", () => {
    const walk = buildWalk([day("2026-12-01", all("held")), day("2026-12-09", all("none"))], "2026-12-09");
    expect(walk.bricks).toBe(5);
    expect(walk.standing).toBe(5);
  });

  it("reads days from before the redesign: anything through is a slip", () => {
    const old = toWatch({ watch_date: "2026-12-14", sealed_at: "x", marks: [
      { enemy: "Anger", gate: "mouth", verdict: "through", when: "Evening", where: "Work" },
      { enemy: "Lust", gate: "eyes", verdict: "held", when: "Night", where: "Home" },
    ] });
    const v = dayVerdicts(old);
    expect(v.mouth).toBe("slip");
    expect(v.eyes).toBe("held");
    expect(v.mind).toBe("none");
  });

  it("drops malformed gate entries", () => {
    expect(readGates({ eyes: { v: "maybe" }, ears: { v: "held", hard: "nope", foes: ["Fear", 3] } })).toEqual({
      ears: { v: "held", foes: ["Fear"], came: undefined, hard: undefined, how: undefined, improve: undefined },
    });
  });

  it("notices time away only from three days", () => {
    const w = (today: string) => buildWalk([day("2026-12-01", all("held"))], today);
    expect(daysAway(w("2026-12-03"), "2026-12-03")).toBeNull();
    expect(daysAway(w("2026-12-05"), "2026-12-05")).toBe(3);
  });
});

describe("Walk in Victory: progress and the weekly recap", () => {
  const week = [
    day("2026-12-12", all("held"), { prayer_minutes: 15 }),
    day("2026-12-13", { ...all("held"), mouth: { v: "slip", improve: "Pray before the meeting" } }),
    day("2026-12-14", all("held"), { prayer_minutes: 20, word_read: "James 3", word_detail: { heard: "Bridle it" } }),
  ];

  it("compares gates held with and without prayer", () => {
    const c = strengthWorks(week, null, "2026-12-18").prayer;
    expect(c).toEqual({ withN: 10, withHeld: 10, withoutN: 5, withoutHeld: 4 });
  });

  it("counts gates held per week", () => {
    const w = weeklyHeld(week, "2026-12-18", 2);
    expect(w[1]).toEqual({ end: "2026-12-18", held: 14, slips: 1 });
  });

  it("names strong points, weak points and next steps, their own words first", () => {
    const r = weekRecap(week, "2026-12-18");
    expect(r.daysKept).toBe(3);
    expect(r.slips).toBe(1);
    expect(r.weak.some((s) => s.startsWith("Mouth gate: slipped 1 time"))).toBe(true);
    expect(r.weak).toContain("Every day you slipped was a day without prayer.");
    expect(r.next[0]).toBe("Mouth gate: Pray before the meeting");
    expect(r.strong.some((s) => s.includes("Eye gate"))).toBe(true);
    const d14 = r.journal.find((d) => d.date === "2026-12-14")!;
    expect(d14.lines.find((l) => l.kind === "word")!.text).toContain("Heard from God: Bridle it");
  });
});

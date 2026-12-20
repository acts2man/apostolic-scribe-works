import { describe, expect, it } from "vitest";
import { buildWalk } from "@/lib/victoryWalk";
import { toWatch, type Watch } from "@/lib/victoryWall";
import { buildAreas } from "@/lib/victoryKnows";
import type { VictoryProfile } from "@/hooks/useVictoryProfile";

const day = (watch_date: string, gates: Record<string, unknown>, extra: Record<string, unknown> = {}): Watch =>
  toWatch({ watch_date, gates, sealed_at: `${watch_date}T22:00:00Z`, marks: [], ...extra });
const area = (areas: ReturnType<typeof buildAreas>, key: string) => areas.find((a) => a.key === key)!;
const empty = (a: ReturnType<typeof buildAreas>[number]) => a.prose.length + a.chips.length + a.record.length === 0;

describe("What Michael knows: the breakdown", () => {
  it("with no profile and no check-ins every area is empty, with its own hint", () => {
    const areas = buildAreas(null, buildWalk([], "2026-12-20"), [], "2026-12-20");
    expect(areas.map((a) => a.key)).toEqual(["who", "season", "dealing", "strong", "themes", "now"]);
    areas.forEach((a) => { expect(empty(a)).toBe(true); expect(a.empty.length).toBeGreaterThan(10); });
  });

  it("reads the profile, older lists included, without repeats", () => {
    const p = {
      background_summary: "Raised in church", spiritual_journey: null, current_season: "Rebuilding",
      strengths: ["Prayer"], disciplines: ["prayer", "Fasting"], weakness_areas: ["Anger"], battle_areas: ["anger", "Lust"],
      life_themes: [], growth_areas: ["Patience"], baptized_in_jesus_name: true, filled_with_holy_ghost: null,
      church_connected: true, church_name: "First Church",
    } as unknown as VictoryProfile;
    const areas = buildAreas(p, buildWalk([], "2026-12-20"), [], "2026-12-20");
    expect(area(areas, "who").prose).toEqual([{ label: "Your story", text: "Raised in church" }]);
    expect(area(areas, "who").chips).toEqual(["Baptized in Jesus’ name", "At First Church"]);
    expect(area(areas, "season").prose[0].text).toBe("Rebuilding");
    expect(area(areas, "dealing").chips).toEqual(["Anger", "Lust"]);
    expect(area(areas, "strong").chips).toEqual(["Prayer", "Fasting"]);
    expect(area(areas, "themes").chips).toEqual(["Patience"]);
  });

  it("reads the check-ins: slips, clean gates, this week and their own next-time words", () => {
    const watches = [
      day("2026-12-18", { eyes: { v: "slip", improve: "Phone out of the bedroom" }, mouth: { v: "held" } }, { prayer_minutes: 20 }),
      day("2026-12-19", { eyes: { v: "held" }, mouth: { v: "held" } }),
    ];
    const walk = buildWalk(watches, "2026-12-20");
    const areas = buildAreas(null, walk, watches, "2026-12-20");
    expect(area(areas, "dealing").record[0]).toMatch(/^Eye gate: slipped 1 of 2 times/);
    expect(area(areas, "strong").record[0]).toMatch(/^Mouth gate: held every time/);
    const now = area(areas, "now").record;
    expect(now[0]).toMatch(/^Your last check-in was Sat, Dec 19/);
    expect(now.some((l) => l.includes("prayer on 1 of 7 days (20 minutes)"))).toBe(true);
    expect(now.some((l) => l.startsWith("The gate to guard: the Eye gate"))).toBe(true);
    expect(now.some((l) => l.includes("Phone out of the bedroom"))).toBe(true);
  });
});

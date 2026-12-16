import { describe, it, expect } from "vitest";
import { BYO, PLANS, byoEstimate } from "@/data/plans";

describe("own-key plan", () => {
  it("fee is half the standard price", () => {
    for (const id of ["believer", "minister"] as const) {
      const p = PLANS.find((x) => x.id === id)!;
      expect(BYO.fee[id]).toBeCloseTo(p.price / 2, 1);
    }
  });
  it("saves at every level of use, more the heavier the use", () => {
    const light = byoEstimate("minister", 100), mid = byoEstimate("minister", 350), heavy = byoEstimate("minister", 700);
    expect(light.saves).toBeGreaterThan(0);
    expect(mid.saves).toBeGreaterThan(0);
    expect(heavy.saves).toBeGreaterThan(mid.saves);
    expect(heavy.standard).toBeGreaterThan(PLANS[2].price);
  });
});

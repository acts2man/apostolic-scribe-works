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
    const light = byoEstimate("minister", 1000), mid = byoEstimate("minister", 3500), heavy = byoEstimate("minister", 7000);
    expect(light.saves).toBeGreaterThan(0);
    expect(mid.saves).toBeGreaterThan(0);
    expect(heavy.saves).toBeGreaterThan(mid.saves);
    expect(heavy.standard).toBeGreaterThan(PLANS[2].price);
  });
});

describe("yearly plans (two months free; owner, 2026-12-19)", () => {
  it("cost ten months of the monthly price, rounded down to a whole dollar", async () => {
    const { planPrice, VICTORY_ADDON } = await import("@/data/plans");
    for (const p of PLANS.filter((x) => x.price > 0)) {
      expect(p.yearly).toBe(Math.floor(p.price * 10));
      expect(planPrice(p, true, "year")).toBe(p.yearly + VICTORY_ADDON.yearly);
      expect(planPrice(p, false, "month")).toBe(p.price);
    }
    expect(VICTORY_ADDON.yearly).toBe(VICTORY_ADDON.price * 10);
  });
  it("credits are in the ×10 units", async () => {
    const { TRIAL, VICTORY_ADDON, PACKS } = await import("@/data/plans");
    expect(PLANS.map((p) => p.credits)).toEqual([0, 1500, 3500]);
    expect([TRIAL.credits, VICTORY_ADDON.credits, BYO.credits]).toEqual([750, 500, 250]);
    expect(PACKS.map((p) => p.credits)).toEqual([500, 1500, 5000]);
  });
});

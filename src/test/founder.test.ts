import { describe, expect, it } from "vitest";
import { afterPercentOff, daysLeft, halfPrice, paysLater } from "@/lib/founder";
import { PLANS, VICTORY_ADDON } from "@/data/plans";

describe("founding tester prices", () => {
  it("shows half of each plan, rounded up so it is never less than the charge", () => {
    const at = (id: string, v: boolean) => halfPrice(PLANS.find((p) => p.id === id)!.price + (v ? VICTORY_ADDON.price : 0));
    expect([at("believer", false), at("believer", true), at("minister", false), at("minister", true)]).toEqual([7.5, 10, 17.5, 20]);
  });
  it("leaves everyone else's price alone", () => {
    expect(afterPercentOff(34.99, 0)).toBe(34.99);
    expect(afterPercentOff(34.99, undefined)).toBe(34.99);
    expect(afterPercentOff(39.99, 50)).toBe(20);
    expect(afterPercentOff(349, 50)).toBe(174.5);
  });
});

describe("the free month", () => {
  const now = Date.parse("2027-01-01T12:00:00Z");
  it("counts days left and never goes below zero", () => {
    expect(daysLeft("2027-01-31T12:00:00Z", now)).toBe(30);
    expect(daysLeft("2027-01-01T18:00:00Z", now)).toBe(1);
    expect(daysLeft("2026-12-01T00:00:00Z", now)).toBe(0);
  });
  it("only promises a later first payment when Stripe can wait (more than 48 hours)", () => {
    expect(paysLater({ free_until: "2027-01-05T12:00:00Z" }, now)).toBe(true);
    expect(paysLater({ free_until: "2027-01-03T12:00:00Z" }, now)).toBe(false);
  });
});

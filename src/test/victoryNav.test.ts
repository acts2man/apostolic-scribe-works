import { describe, expect, it, beforeEach } from "vitest";
import { inVictory, victoryUp } from "@/lib/victoryNav";
import { DEFAULT_LOCK, isVictoryOpen, lockMinutes, lockVictory, markUnlocked, setLockMinutes, stillOpen, touchVictory } from "@/lib/victoryLock";

describe("Back inside Walk in Victory", () => {
  it("goes up within the section and stops at Today", () => {
    expect(victoryUp("/victory/wall/eyes")).toEqual({ to: "/victory/wall", label: "My Wall" });
    expect(victoryUp("/victory/wall")).toEqual({ to: "/victory", label: "Today" });
    expect(victoryUp("/victory/progress")).toEqual({ to: "/victory", label: "Today" });
    expect(victoryUp("/victory/foundation")).toEqual({ to: "/victory", label: "Today" });
    expect(victoryUp("/victory/getting-started")).toEqual({ to: "/victory", label: "Today" });
    expect(victoryUp("/victory")).toBeNull();
    expect(victoryUp("/victory/")).toBeNull();
  });
  it("knows what is in the section", () => {
    expect(inVictory("/victory")).toBe(true);
    expect(inVictory("/victory/wall")).toBe(true);
    expect(inVictory("/victory-assistant")).toBe(false);
    expect(inVictory("/bible")).toBe(false);
  });
});

describe("How long Victory stays open", () => {
  beforeEach(() => { localStorage.clear(); lockVictory(); });

  it("defaults to 5 minutes and keeps only the four choices", () => {
    expect(lockMinutes("u1")).toBe(DEFAULT_LOCK);
    setLockMinutes("u1", 15);
    expect(lockMinutes("u1")).toBe(15);
    localStorage.setItem("mos-victory-lock-min:u1", "7");
    expect(lockMinutes("u1")).toBe(5);
    expect(lockMinutes(null)).toBe(5);
  });

  it("stays open until the chosen minutes pass without use", () => {
    expect(stillOpen(0, 4 * 60_000, 5)).toBe(true);
    expect(stillOpen(0, 5 * 60_000, 5)).toBe(false);
    const t = 1_000_000;
    markUnlocked("u1", t);
    expect(isVictoryOpen("u1", t + 4 * 60_000)).toBe(true);
    touchVictory("u1", t + 4 * 60_000);
    expect(isVictoryOpen("u1", t + 8 * 60_000)).toBe(true);
    expect(isVictoryOpen("u1", t + 9 * 60_000 + 1)).toBe(false);
    // Once locked it stays locked.
    expect(isVictoryOpen("u1", t + 4 * 60_000)).toBe(false);
  });

  it("is never open for another account, and locks on demand", () => {
    markUnlocked("u1", 0);
    expect(isVictoryOpen("u2", 1)).toBe(false);
    expect(isVictoryOpen("u1", 1)).toBe(true);
    lockVictory();
    expect(isVictoryOpen("u1", 1)).toBe(false);
  });

  it("follows a longer choice", () => {
    setLockMinutes("u1", 30);
    markUnlocked("u1", 0);
    expect(isVictoryOpen("u1", 29 * 60_000)).toBe(true);
  });
});

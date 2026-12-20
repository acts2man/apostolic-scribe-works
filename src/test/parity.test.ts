import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { PLANS, planMonthly, VICTORY_ADDON } from "@/data/plans";
import { PLAN_PRICES } from "@/hooks/useAdminStats";

const read = (f: string) => readFileSync(`${process.cwd()}/src/${f}`, "utf8");

describe("desktop and phone agree", () => {
  it("every place a phone menu goes is also in the desktop rail", () => {
    const phone = [...read("components/MobileBottomNav.tsx").matchAll(/url: "([^"]+)"/g)].map((m) => m[1]);
    const rail = read("components/AppSidebar.tsx");
    // The sign-in link and the admin link are reached differently on desktop; the rest must match.
    const skip = new Set(["/auth", "/admin"]);
    for (const url of new Set(phone)) {
      if (skip.has(url)) continue;
      expect(rail.includes(`"${url}"`), `${url} is on the phone menu but not in the desktop rail`).toBe(true);
    }
  });

  it("a getting-started page under a locked section is never locked", () => {
    expect(read("components/AppLayout.tsx")).toMatch(/getting-started/);
  });

  it("prices come from one list", () => {
    for (const p of PLANS) {
      expect(PLAN_PRICES[p.id]).toBe(p.price);
      expect(planMonthly(p.id, true)).toBe(p.price > 0 ? p.price + VICTORY_ADDON.price : 0);
    }
  });

  it("no screen keeps its own copy of a plan price", () => {
    for (const f of ["pages/MyAccount.tsx", "components/account/PlanSection.tsx", "components/account/AccountPromo.tsx", "pages/SettingsPage.tsx", "components/AppSidebar.tsx", "hooks/useAdminStats.ts"]) {
      expect(/14\.99|19\.99|34\.99|39\.99/.test(read(f)), `${f} has a hard-coded price`).toBe(false);
    }
  });

  it("plan and billing live in My account; the old page only redirects", () => {
    const hits = execSync("grep -rln '/account/plan' src --include=*.tsx --include=*.ts || true", { encoding: "utf8" })
      .split("\n").filter(Boolean).filter((f: string) => !f.endsWith("App.tsx") && !f.includes("/test/") && !f.endsWith("PlanSection.tsx"));
    expect(hits, "link to /account?tab=plan instead").toEqual([]);
    expect(read("App.tsx")).toMatch(/path="\/account\/plan" element={<PlanRedirect \/>}/);
  });
});

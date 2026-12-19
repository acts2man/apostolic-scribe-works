import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { normalizeReferralCode, referralBaseCents, referralCashCents, referralCredits } from "../../supabase/functions/_shared/referral-math";
import { cashFor, creditsFor } from "@/hooks/useReferrals";
import { normalizeCode } from "@/lib/referral";

describe("referral rewards (owner's rates: 15% cash, 30% credits)", () => {
  it("pays the approved amounts on each plan", () => {
    expect(referralCashCents(1499, 15)).toBe(225);
    expect(referralCashCents(3499, 15)).toBe(525);
    expect(referralCashCents(1999, 15)).toBe(300);
    expect(referralCashCents(3999, 15)).toBe(600);
    expect(referralCredits(1499, 30)).toBe(450);
    expect(referralCredits(3499, 30)).toBe(1050);
    expect(referralCredits(1999, 30)).toBe(600);
    expect(referralCredits(14900, 30)).toBe(4470); // a yearly Believer payment
    expect(referralCredits(3999, 30)).toBe(1200);
  });
  it("the page shows what the server pays", () => {
    for (const price of [14.99, 19.99, 34.99, 39.99, 7.49, 17.49]) {
      const cents = Math.round(price * 100);
      expect(creditsFor(price, 30)).toBe(referralCredits(cents, 30));
      expect(Math.round(cashFor(price, 15) * 100)).toBe(referralCashCents(cents, 15));
    }
  });
  it("earns on what was paid, before tax, never on a $0 trial invoice", () => {
    expect(referralBaseCents({ amount_paid: 0 })).toBe(0);
    expect(referralBaseCents({ amount_paid: 3499 })).toBe(3499);
    expect(referralBaseCents({ amount_paid: 3779, total_taxes: [{ amount: 280 }] })).toBe(3499);
    expect(referralBaseCents({ amount_paid: 3779, tax: 280 })).toBe(3499);
    expect(referralBaseCents({ amount_paid: 100, total_taxes: [{ amount: 500 }] })).toBe(0);
  });
  it("reads codes the same way in the browser and on the server", () => {
    for (const raw of ["johnson42", " JOHNSON-42 ", "jo hn son42!", "x".repeat(30)]) {
      expect(normalizeCode(raw)).toBe(normalizeReferralCode(raw));
    }
    expect(normalizeReferralCode(" johnson-42 ")).toBe("JOHNSON42");
  });
});

describe("referral plumbing", () => {
  const read = (f: string) => readFileSync(`${process.cwd()}/${f}`, "utf8");
  it("both checkouts carry the referral code to Stripe", () => {
    for (const f of ["supabase/functions/start-checkout/index.ts", "supabase/functions/create-checkout/index.ts"]) {
      const s = read(f);
      expect(s).toMatch(/referral_code/);
      expect(s).toMatch(/subscription_data: \{ metadata: \{[^}]*\.\.\.referralMeta/);
    }
  });
  it("the webhook listens for chargebacks, and stripe-setup subscribes to them", () => {
    expect(read("supabase/functions/stripe-webhook/index.ts")).toMatch(/case "charge\.dispute\.created"/);
    expect(read("supabase/functions/stripe-setup/index.ts")).toMatch(/"charge\.dispute\.created"/);
  });
  it("referral tables are never edited while viewing as a member", () => {
    const s = read("src/lib/viewAs.ts");
    expect(s).toMatch(/NO_EDIT_TABLE = \/\^\(referral_\.\*\|referrals\|/);
    expect(s).toMatch(/"my_referrals"/);
  });
});

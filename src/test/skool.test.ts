import { describe, expect, it } from "vitest";
import { centsAfterOff, firstFullPriceBill, nextMonth, sweepStep } from "../../supabase/functions/_shared/discount";
import { renderSkoolEndingEmail } from "../../supabase/functions/_shared/email-templates";
import { missingFrom, skoolPrice, skoolVictory } from "@/lib/skool";

const at = (s: string) => Date.parse(s);
const iso = (n: number) => new Date(n).toISOString();

describe("Skool member prices", () => {
  it("are 30% off, to the cent", () => {
    expect([skoolPrice("believer", false), skoolPrice("believer", true), skoolPrice("minister", false), skoolPrice("minister", true), skoolVictory()])
      .toEqual([10.49, 13.99, 24.49, 27.99, 3.5]);
  });
  it("leave a price with no discount alone, and never undercut a half cent", () => {
    expect(centsAfterOff(3499, 0)).toBe(3499);
    expect(centsAfterOff(3999, 50)).toBe(2000);
  });
});

describe("ending a discount", () => {
  const now = at("2027-02-01T12:00:00Z");
  it("starts the normal price at the next bill when that leaves 7 days, else a month later", () => {
    expect(iso(firstFullPriceBill(at("2027-02-08T12:00:00Z"), now))).toBe("2027-02-08T12:00:00.000Z");
    expect(iso(firstFullPriceBill(at("2027-02-08T11:00:00Z"), now))).toBe("2027-03-08T11:00:00.000Z");
  });
  it("counts months the way a bill on the 31st does", () => {
    expect(iso(nextMonth(at("2027-01-31T09:00:00Z")))).toBe("2027-02-28T09:00:00.000Z");
    expect(iso(nextMonth(at("2027-12-15T09:00:00Z")))).toBe("2028-01-15T09:00:00.000Z");
  });
  it("reminds once about 10 days before, and takes the coupon off 3 days before", () => {
    const m = { ending_at: iso(now), full_price_on: "2027-03-08T12:00:00Z", reminded_at: null as string | null };
    const on = (d: string) => sweepStep(m, at(`${d}T12:00:00Z`));
    expect([on("2027-02-10"), on("2027-02-26"), on("2027-03-02"), on("2027-03-05")]).toEqual([null, "remind", null, "remove"]);
    expect(sweepStep({ ...m, reminded_at: iso(now) }, at("2027-02-26T12:00:00Z"))).toBeNull();
  });
  it("sends no reminder right behind the first email", () => {
    expect(sweepStep({ ending_at: iso(now), full_price_on: "2027-02-09T12:00:00Z", reminded_at: null }, now + 3600_000)).toBeNull();
  });
  it("names the price, the date and how to cancel, and escapes names", () => {
    const m = renderSkoolEndingEmail({ name: "<b>Ann</b>", plan: "Believer", now: "$10.49", then: "$14.99", date: "March 8, 2027", reminder: false });
    for (const t of [m.html, m.text]) for (const w of ["$10.49", "$14.99", "March 8, 2027", "Cancel"]) expect(t).toContain(w);
    expect(m.html).not.toContain("<b>Ann</b>");
  });
});

describe("the monthly check", () => {
  const m = (skool_name: string, skool_email: string, email = skool_email) => ({ skool_name, skool_email, email });
  const people = [m("Ann Lee", "ann@church.org"), m("José Cruz", "jose@x.org"), m("Bo Ray", "old@x.org", "bo@new.org"), m("Ann Leeds", "leeds@x.org")];
  it("finds people by either email or their Skool name, in a CSV or plain text", () => {
    const csv = 'FirstName,LastName,Email\n"Ann","Lee",other@x.org\nX,Y,BO@NEW.org\nJose,Cruz,';
    expect(missingFrom(csv, people).map((p) => p.skool_name)).toEqual(["Ann Leeds"]);
  });
  it("does not take part of a longer name as a match", () => {
    expect(missingFrom("Ann Leeds", people).map((p) => p.skool_name)).toEqual(["Ann Lee", "José Cruz", "Bo Ray"]);
  });
});

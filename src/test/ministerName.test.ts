import { describe, expect, it } from "vitest";
import { greetingName } from "@/lib/ministerName";

describe("greetingName", () => {
  it("joins title and last name", () => {
    expect(greetingName("Troy Johnson", "Pastor")).toBe("Pastor Johnson");
    expect(greetingName("Mary Ann Jones", "Bishop")).toBe("Bishop Jones");
  });
  it("uses the first name with no title", () => expect(greetingName("Troy Johnson", null)).toBe("Troy"));
  it("does not double a title already typed into the name", () => {
    expect(greetingName("Pastor Zotzman", "Pastor")).toBe("Pastor Zotzman");
    expect(greetingName("Pastor Zotzman", null)).toBe("Zotzman");
  });
  it("handles a missing name", () => {
    expect(greetingName(null, null)).toBe("");
    expect(greetingName("", "Elder")).toBe("Elder");
  });
});

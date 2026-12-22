import { describe, expect, it } from "vitest";
import { displayError, messageFromFunctionError } from "@/lib/edgeFunctionError";

/** A dropped connection used to show as "TypeError: Failed to fetch". */
describe("a request that never got an answer", () => {
  it.each(["TypeError: Failed to fetch", "Load failed", "NetworkError when attempting to fetch resource."])(
    "%s reads as plain words", async (message) => {
      expect(displayError({ message }, "Failed to update note")).toBe("Failed to update note. Check your connection and try again.");
      expect(await messageFromFunctionError({ message }, "Your check-in didn’t save. Try again.")).toBe("Your check-in didn’t save. Try again. Check your connection.");
    });
  it("leaves the server's own message alone", () => {
    expect(displayError({ message: "Enter a scripture first." }, "x")).toBe("Enter a scripture first.");
  });
});

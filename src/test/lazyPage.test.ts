import { beforeEach, describe, expect, it, vi } from "vitest";

const reload = vi.fn(() => true);
vi.mock("@/lib/chunkReload", async (orig) => ({
  ...(await orig<typeof import("@/lib/chunkReload")>()),
  reloadForNewVersion: () => reload(),
}));

import { loadOrReload } from "@/lib/lazyPage";

const settled = async (p: Promise<unknown>) => {
  let done = false;
  p.then(() => { done = true; }, () => { done = true; });
  await new Promise((r) => setTimeout(r, 20));
  return done;
};

describe("page files across a release", () => {
  beforeEach(() => { reload.mockReset(); reload.mockReturnValue(true); });

  it("passes a page through when it loads", async () => {
    await expect(loadOrReload(async () => ({ default: "Page" }))).resolves.toEqual({ default: "Page" });
    expect(reload).not.toHaveBeenCalled();
  });

  it("reloads and never hands React an undefined module when the file is gone", async () => {
    const p = loadOrReload(() => Promise.reject(new TypeError("Failed to fetch dynamically imported module: /assets/StudyTools-old.js")));
    expect(await settled(p)).toBe(false); // stays on the loading space until the new version arrives
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("lets the error through when it already reloaded in the last minute", async () => {
    reload.mockReturnValue(false);
    await expect(loadOrReload(() => Promise.reject(new Error("Unable to preload CSS for /assets/engine.css")))).rejects.toThrow(/preload CSS/);
  });

  it("does not reload for an ordinary error", async () => {
    await expect(loadOrReload(() => Promise.reject(new Error("boom")))).rejects.toThrow("boom");
    expect(reload).not.toHaveBeenCalled();
  });
});

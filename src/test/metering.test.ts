import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, existsSync } from "node:fs";

const dir = `${process.cwd()}/supabase/functions`;

describe("every function that calls a model is metered", () => {
  it("is served through withCredits or withMeter", () => {
    const missing: string[] = [];
    for (const name of readdirSync(dir)) {
      const f = `${dir}/${name}/index.ts`;
      if (!existsSync(f)) continue;
      const src = readFileSync(f, "utf8");
      const callsModel = /api\.anthropic\.com|api\.openai\.com|_shared\/corpus|_shared\/doctrinal-voice|\bcallClaude|\bcallAI/.test(src);
      if (callsModel && !/withCredits|withMeter/.test(src)) missing.push(name);
    }
    expect(missing, `these call a model but are not metered: ${missing.join(", ")}`).toEqual([]);
  });
});

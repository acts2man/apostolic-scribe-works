import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { safeHtml } from "@/lib/safeHtml";

describe("safeHtml", () => {
  it.each([
    `<img src=x onerror="alert(1)">`,
    `<script>alert(1)</script><p>ok</p>`,
    `<a href="javascript:alert(1)">x</a>`,
    `<svg><script>alert(1)</script></svg>`,
    `<iframe srcdoc="<script>alert(1)</script>"></iframe>`,
    `<p onclick="alert(1)">x</p>`,
    `<form action="https://evil.example"><input name="password"></form>`,
    `<style>body{display:none}</style>`,
  ])("removes what could run or mislead: %s", (bad) => {
    const out = safeHtml(bad);
    expect(out).not.toMatch(/<script|onerror|onclick|javascript:|<iframe|<form|<input|<style/i);
  });

  it("keeps the formatting a study and a manuscript use", () => {
    const good = `<h2 class="t">Title</h2><p style="color: red"><strong>Hosea</strong> <em>1</em><mark>x</mark></p><ul><li>a</li></ul><blockquote>q</blockquote>`;
    expect(safeHtml(good)).toBe(good.replace("color: red", "color: red"));
  });

  it("answers empty text for nothing", () => {
    expect(safeHtml(null)).toBe("");
    expect(safeHtml(undefined)).toBe("");
  });
});

/** Files whose HTML is written by us in the source, never stored or generated. */
const OURS = ["components/ui/chart.tsx", "components/resources/GuidePage.tsx", "components/site/hero3d/"];

it("every place that sets raw HTML goes through a sanitizer", () => {
  const root = join(process.cwd(), "src");
  const files: string[] = [];
  const walk = (d: string) => readdirSync(d).forEach((f) => {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p); else if (/\.tsx?$/.test(f) && !p.includes("/test/")) files.push(p);
  });
  walk(root);
  const bad: string[] = [];
  for (const f of files) {
    const rel = f.slice(root.length + 1);
    if (OURS.some((o) => rel.startsWith(o))) continue;
    for (const m of readFileSync(f, "utf8").matchAll(/(?:__html:|\.innerHTML\s*=)\s*([^;\n}]+)/g)) {
      if (!/^(safeHtml|sanitizeSectionHtml)\(/.test(m[1].trim())) bad.push(`${rel}: ${m[0].trim()}`);
    }
  }
  expect(bad).toEqual([]);
});

// Public-site smoke test: opens every public page on a desktop and a phone,
// and fails on a page error, a console error, a failed request, a broken
// image, a missing heading or a horizontal scroll on the phone.
// It never signs in and never submits a form, so it is safe against production.
//
//   node scripts/smoke/public-site.cjs [baseUrl]
//   (default https://getministryos.com; writes scripts/smoke/out/public-site.json)
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const BASE = (process.argv[2] || process.env.SMOKE_BASE_URL || "https://getministryos.com").replace(/\/$/, "");
const PAGES = [
  "/", "/features", "/how-it-works", "/for-ministers", "/for-believers", "/victory-assistant",
  "/pricing", "/about", "/contact", "/privacy", "/terms", "/affiliates", "/affiliate-agreement", "/r/NOSUCHCODE", "/demo/", "/auth", "/reset-password",
  "/checkout/believer", "/checkout/minister", "/this-page-does-not-exist",
];
// App pages a visitor can open as a guest: they must not crash or fail with a 5xx, and /admin must turn them away.
const GUARDED = ["/dashboard", "/bible", "/study-engine", "/message-builder", "/account", "/admin", "/victory"];
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844, isMobile: true, hasTouch: true } };
// Noise that is not ours (browser extensions, third-party beacons).
const IGNORE = [/favicon/, /chrome-extension:/, /net::ERR_ABORTED.*\.(mp4|webm)/, /Download the React DevTools/,
  /User attempted to access non-existent route/,          // the 404 page's own log line
  ...(process.env.SMOKE_IGNORE ? [new RegExp(process.env.SMOKE_IGNORE)] : [])];
// Signed-out visitors may browse the app shell (guest mode, by design); a page there may ask a
// server function and get 401. Only a 5xx, a crash or a broken image counts as a failure.
const GUEST_OK = [/status: 401|status of 401|http 401|"Unauthorized"|Invalid session/];

(async () => {
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  const results = [];
  for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch });
    for (const p of [...PAGES, ...GUARDED]) {
      const page = await ctx.newPage();
      const problems = [];
      page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
      page.on("console", (m) => { if (m.type() === "error" && !IGNORE.some((r) => r.test(m.text()))) problems.push(`console: ${m.text().slice(0, 200)}`); });
      page.on("requestfailed", (r) => { const t = `${r.failure()?.errorText} ${r.url()}`; if (!IGNORE.some((x) => x.test(t))) problems.push(`requestfailed: ${t.slice(0, 200)}`); });
      page.on("response", (r) => { if (r.status() >= 400 && !IGNORE.some((x) => x.test(r.url()))) problems.push(`http ${r.status()}: ${r.url().slice(0, 160)}`); });
      const t0 = Date.now();
      let status = 0;
      try {
        const res = await page.goto(BASE + p, { waitUntil: "networkidle", timeout: 45000 });
        status = res?.status() ?? 0;
        await page.waitForTimeout(800);
      } catch (e) { problems.push(`goto: ${e.message.split("\n")[0]}`); }
      const ms = Date.now() - t0;
      const info = await page.evaluate(() => {
        const imgs = [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc).map((i) => i.currentSrc);
        const h1 = [...document.querySelectorAll("h1")].map((h) => h.textContent.trim()).filter(Boolean);
        const overflow = document.documentElement.scrollWidth - window.innerWidth;
        const text = document.body.innerText || "";
        return { imgs, h1, overflow, title: document.title, oldName: /Kingdom ?OS|Apostolic Scribe|Ministry OS\b/.test(text + document.title), noAlt: [...document.images].filter((i) => !i.hasAttribute("alt")).length, path: location.pathname };
      }).catch(() => ({ imgs: [], h1: [], overflow: 0, title: "", oldName: false, noAlt: 0, path: "" }));
      if (info.imgs.length) problems.push(`broken images: ${info.imgs.slice(0, 3).join(", ")}`);
      if (!info.h1.length && !GUARDED.includes(p)) problems.push("no h1 heading");
      if (vpName === "phone" && info.overflow > 2) problems.push(`sideways scroll on phone: ${info.overflow}px`);
      if (info.oldName) problems.push("retired product name or 'Ministry OS' (two words) in page text");
      if (GUARDED.includes(p)) for (let i = problems.length - 1; i >= 0; i--) if (GUEST_OK.some((r) => r.test(problems[i]))) problems.splice(i, 1);
      if (p === "/admin" && info.path.startsWith("/admin")) problems.push("admin page shown to a visitor");
      results.push({ viewport: vpName, path: p, status, ms, title: info.title, endedAt: info.path, imagesWithoutAlt: info.noAlt, problems });
      await page.close();
    }
    await ctx.close();
  }
  await browser.close();
  const out = path.join(__dirname, "out");
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "public-site.json"), JSON.stringify({ base: BASE, at: new Date().toISOString(), results }, null, 2));
  let failed = 0;
  for (const r of results) {
    const ok = r.problems.length === 0;
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"} ${r.viewport.padEnd(7)} ${r.path.padEnd(28)} ${String(r.ms).padStart(6)}ms${ok ? "" : "\n     - " + r.problems.join("\n     - ")}`);
  }
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();

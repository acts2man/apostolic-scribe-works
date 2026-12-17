import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  escapeHtml,
  isValidEmail,
  renderAdminEmail,
  renderConfirmationEmail,
  SENDER,
  telHref,
  type ContactSubmission,
} from "../../supabase/functions/_shared/email-templates";

const base: ContactSubmission = {
  name: `Pastor <b>Jo</b> "Doe" & Co`,
  email: "jo.doe@example.org",
  message: "Line one <script>alert(1)</script>\nLine two & 'three'",
  source: "Contact page",
  reference: "AB12CD34",
};

describe("branded email templates", () => {
  it("escapes everything a person typed", () => {
    for (const r of [renderAdminEmail(base), renderConfirmationEmail(base)]) {
      expect(r.html).not.toContain("<script>");
      expect(r.html).not.toContain("<b>Jo</b>");
      expect(r.html).toContain("&lt;script&gt;");
    }
    expect(escapeHtml(`"'<>&`)).toBe("&quot;&#39;&lt;&gt;&amp;");
  });

  it("keeps line breaks in the message", () => {
    expect(renderAdminEmail(base).html).toMatch(/alert\(1\)&lt;\/script&gt;<br>Line two/);
  });

  it("returns subject, html and a plain-text version for both", () => {
    for (const r of [renderAdminEmail(base), renderConfirmationEmail(base)]) {
      expect(r.subject.length).toBeGreaterThan(5);
      expect(r.html.startsWith("<!DOCTYPE html>")).toBe(true);
      expect(r.text).toContain("Line two & 'three'");
      expect(r.text).not.toMatch(/<(table|div|p|br)\b/);
    }
  });

  it("brands with the one-word name and the not-monitored note on the confirmation", () => {
    const c = renderConfirmationEmail(base);
    expect(c.html).toContain("Ministry<b");
    expect(c.html + c.text).not.toMatch(/Ministry OS/);
    expect(c.html).toContain(`email ${SENDER.replyTo}`);
    expect(c.text).toContain("This sending address is not monitored");
    expect(c.html).toContain("What happens next");
    expect(SENDER.from).toBe("MinistryOS <noreply@mailappsender.com>");
  });

  it("only links a valid address, and only shows Call when the phone is valid", () => {
    const ok = renderAdminEmail({ ...base, phone: "+1 (916) 555-0100" });
    expect(ok.html).toContain('href="tel:+19165550100"');
    expect(ok.html).toContain("Call now");
    expect(ok.html).toContain('href="mailto:jo.doe@example.org?subject=');

    const bad = renderAdminEmail({ ...base, email: `x" onclick="y`, phone: "javascript:alert(1)" });
    expect(bad.html).not.toContain("mailto:x");
    expect(bad.html).not.toContain("Call now");
    expect(bad.html).not.toContain("tel:");
    expect(bad.html).not.toContain(`" onclick="`);

    const none = renderAdminEmail(base);
    expect(none.html).not.toContain("Call now");
    expect(none.html).not.toMatch(/>Phone</);
  });

  it("validates addresses and phone numbers", () => {
    expect(isValidEmail("a@b.co")).toBe(true);
    expect(isValidEmail("a@b")).toBe(false);
    expect(isValidEmail("a b@c.com")).toBe(false);
    expect(telHref("555-0100")).toBe("tel:5550100");
    expect(telHref("12")).toBeNull();
    expect(telHref("tel:123456789")).toBeNull();
  });

  it("keeps the templates free of network calls and secrets", () => {
    const src = readFileSync("supabase/functions/_shared/email-templates.ts", "utf8");
    expect(src).not.toMatch(/fetch\(|Deno\.env|RESEND_API_KEY/);
  });
});

import DOMPurify from "dompurify";

/**
 * The one way stored or generated HTML reaches the page.
 *
 * A study, a message section or a manuscript is saved as HTML in the member's own rows, and a member
 * can write those rows directly (row security lets them; it is their data). An admin using View As, or
 * the member on another device, then renders it inside a signed-in session. Without this, an
 * `<img onerror>` in a saved study ran as script in whoever opened it (production audit, 2026-12-22).
 *
 * Formatting, classes and inline styles stay. Scripts, event handlers, javascript: links, frames,
 * forms and embedded styles never do. Keep every `dangerouslySetInnerHTML` / `innerHTML` that takes
 * stored or generated text behind it; src/test/safeHtml.test.ts fails otherwise.
 */
export function safeHtml(html: string | null | undefined): string {
  if (!html) return "";
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["style", "form", "input", "button", "textarea", "select", "option", "video", "audio", "source"],
    ALLOW_DATA_ATTR: false,
  });
}

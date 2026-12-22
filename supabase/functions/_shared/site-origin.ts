// Where Stripe sends someone back to. The browser's Origin header is whatever the caller says it is,
// so it is used only when it is one of our own addresses (production audit, 2026-12-22): before this,
// a checkout link could be made that returned the buyer, with their session id, to any site.
const OURS = [
  /^https:\/\/(www\.)?getministryos\.com$/,
  /^https:\/\/([a-z0-9-]+--)?ministry-os\.netlify\.app$/,
  /^http:\/\/localhost:8080$/,
];

export function siteOrigin(req: Request): string {
  const origin = req.headers.get("origin") ?? "";
  if (OURS.some((o) => o.test(origin))) return origin;
  return Deno.env.get("SITE_URL") || "https://getministryos.com";
}

// Which database is this build actually talking to?
//
// Production is the owner's own Supabase project, MinistryOS
// (bxsoxypoztuahqffutge). The retired Lovable Cloud project
// (bhcshmgugozscdkxaqep) still exists as a rollback and still holds a stale
// copy of the data, so a build pointed at it does not fail — it works, against
// the wrong rows. That is the dangerous part: sermons save, the knowledge base
// loads, nothing errors, and the work is simply written somewhere no one is
// looking.
//
// This ran silently for a while because Lovable's platform bot rewrites .env
// back to the Lovable Cloud ref whenever Lovable Cloud is enabled on the
// Lovable project. Netlify's own environment variables override the committed
// file, so production was never affected — but nothing said so out loud.
//
// So: say it out loud. A wrong ref gets a console error and a banner that
// cannot be missed. It deliberately does NOT throw; white-screening the real
// app over a misconfigured variable would be a worse failure than a loud one.

const PRODUCTION_REF = "bxsoxypoztuahqffutge";
const RETIRED_LOVABLE_CLOUD_REF = "bhcshmgugozscdkxaqep";

function refFromUrl(url: string | undefined): string | null {
  if (!url) return null;
  const m = /^https?:\/\/([a-z0-9]+)\.supabase\./i.exec(url.trim());
  return m ? m[1] : null;
}

function showBanner(message: string) {
  if (typeof document === "undefined") return;
  const paint = () => {
    if (document.getElementById("mos-wrong-project-banner")) return;
    const el = document.createElement("div");
    el.id = "mos-wrong-project-banner";
    el.setAttribute("role", "alert");
    el.textContent = message;
    el.style.cssText = [
      "position:fixed", "inset:0 0 auto 0", "z-index:2147483647",
      "background:#7f1d1d", "color:#fff",
      "font:600 13px/1.5 system-ui,sans-serif",
      "padding:10px 16px", "text-align:center", "letter-spacing:.01em",
    ].join(";");
    document.body.appendChild(el);
  };
  if (document.body) paint();
  else document.addEventListener("DOMContentLoaded", paint, { once: true });
}

export function assertProductionProject(): void {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const ref = refFromUrl(url);

  if (!ref) {
    console.error(
      "[MinistryOS] VITE_SUPABASE_URL is missing or unrecognised — no database is configured for this build.",
    );
    showBanner("No database is configured for this build. Set VITE_SUPABASE_URL.");
    return;
  }

  if (ref === PRODUCTION_REF) return;

  const where = ref === RETIRED_LOVABLE_CLOUD_REF
    ? "the retired Lovable Cloud project"
    : "an unrecognised project";

  console.error(
    `[MinistryOS] This build is connected to ${where} (${ref}), not production (${PRODUCTION_REF}).\n` +
    "Anything saved here is written to the wrong database. On Netlify, set VITE_SUPABASE_URL, " +
    "VITE_SUPABASE_PROJECT_ID and VITE_SUPABASE_PUBLISHABLE_KEY to the MinistryOS values.",
  );
  showBanner(
    `Connected to ${where} (${ref}) — not production. Anything saved here goes to the wrong database.`,
  );
}

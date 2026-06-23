import HubHero from "@/components/victory/HubHero";
import { BackButton } from "@/components/shared/BackButton";
import { useVictoryGuide } from "@/hooks/useVictoryGuide";
import { GUIDE_SECTIONS } from "@/lib/victoryGuideContent";

// True when HTML has any visible text (ignores empty <p></p> / &nbsp;).
function hasHtml(s?: string | null): boolean {
  return !!s && !!s.replace(/<[^>]+>/g, "").replace(/&nbsp;/gi, "").trim();
}

// Dark-surface prose for the guide cards — same prose pattern as AuthoredHtml,
// tuned with prose-invert + the Victory palette so lists/quotes read cleanly.
function GuideProse({ html }: { html: string }) {
  return (
    <div
      className="prose prose-invert prose-sm max-w-none leading-relaxed prose-headings:text-warm-white prose-headings:font-display prose-p:text-warm-white/75 prose-li:text-warm-white/75 prose-strong:text-accent prose-em:text-warm-white/85 prose-a:text-accent marker:text-accent/60"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export default function VictoryGettingStarted() {
  const { sections } = useVictoryGuide();
  const byKey = new Map(sections.map((r) => [r.section_key, r]));

  return (
    <div className="max-w-[880px] mx-auto space-y-8">
      <BackButton className="mb-2" />
      <div className="pt-4">
        <HubHero
          label="Victory Assistant"
          title="Getting Started"
          subtitle="Your map of how everything here works — and how to begin. Come back anytime."
        />
      </div>

      <div className="space-y-5">
        {GUIDE_SECTIONS.map((sec, i) => {
          const row = byKey.get(sec.key);
          // Admin's published, non-empty edit overrides the built-in default.
          const html = row?.is_published && hasHtml(row?.body_html) ? (row!.body_html as string) : sec.defaultHtml;
          const title = row?.is_published && row?.title?.trim() ? row.title : sec.title;
          const Icon = sec.icon;
          return (
            <section
              key={sec.key}
              className="relative overflow-hidden rounded-[1.5rem] border border-accent/20 bg-charcoal-black p-6 md:p-7"
              style={{
                boxShadow:
                  "0 18px 44px -26px hsl(var(--gold) / 0.18), inset 0 1px 0 hsl(var(--warm-white) / 0.04)",
              }}
            >
              <div
                className="pointer-events-none absolute inset-0"
                style={{ background: "linear-gradient(180deg, hsl(var(--gold) / 0.05) 0%, transparent 55%)" }}
              />
              <div className="relative">
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/15 text-accent shrink-0">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] tabular-nums font-semibold text-accent/50">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h2 className="font-display text-xl md:text-2xl text-warm-white leading-tight">{title}</h2>
                  </div>
                </div>
                <GuideProse html={html} />
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

import HubHero from "@/components/victory/HubHero";
import { BackButton } from "@/components/shared/BackButton";
import { useVictoryGuide } from "@/hooks/useVictoryGuide";
import { GUIDE_SECTIONS } from "@/lib/victoryGuideContent";

// True when HTML has any visible text (ignores empty <p></p> / &nbsp;).
function hasHtml(s?: string | null): boolean {
  return !!s && !!s.replace(/<[^>]+>/g, "").replace(/&nbsp;/gi, "").trim();
}

// Dark-surface guide prose. The Tailwind Typography plugin isn't registered in
// this project, so `prose-*` variants are no-ops — we style child tags via
// arbitrary `[&_tag]:` variants so text stays readable on the dark card.
function GuideProse({ html }: { html: string }) {
  return (
    <div
      className={[
        "max-w-none text-sm leading-relaxed text-warm-white/80",
        "[&_p]:text-warm-white/80 [&_p]:my-3",
        "[&_h1]:text-warm-white [&_h2]:text-warm-white [&_h3]:text-warm-white [&_h4]:text-warm-white",
        "[&_h1]:font-display [&_h2]:font-display [&_h3]:font-display",
        "[&_strong]:text-accent [&_strong]:font-semibold",
        "[&_em]:text-warm-white/90",
        "[&_a]:text-accent hover:[&_a]:text-accent/80 [&_a]:underline",
        "[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-3",
        "[&_li]:text-warm-white/80 [&_li]:my-1 [&_li]:marker:text-accent/70",
        "[&_blockquote]:border-l-2 [&_blockquote]:border-accent/50 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-warm-white/75",
        "[&_code]:text-accent [&_code]:bg-warm-white/5 [&_code]:px-1 [&_code]:rounded",
        "[&_hr]:border-warm-white/15 [&_hr]:my-4",
      ].join(" ")}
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

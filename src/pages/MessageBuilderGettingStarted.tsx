import { Sparkles } from "lucide-react";
import { BackButton } from "@/components/shared/BackButton";
import { useMessageBuilderGuide } from "@/hooks/useMessageBuilderGuide";
import { MESSAGE_GUIDE_SECTIONS } from "@/lib/messageBuilderGuideContent";

import builderOverview from "@/assets/mb-guide/builder-overview.png.asset.json";
import sevenMovements from "@/assets/mb-guide/seven-movements.png.asset.json";
import preachingStyles from "@/assets/mb-guide/preaching-styles.png.asset.json";
import manuscriptImg from "@/assets/mb-guide/manuscript.png.asset.json";
import pulpitMode from "@/assets/mb-guide/pulpit-mode.png.asset.json";
import mySermonsImg from "@/assets/mb-guide/my-sermons.png.asset.json";

// True when HTML has any visible text (ignores empty <p></p> / &nbsp;).
function hasHtml(s?: string | null): boolean {
  return !!s && !!s.replace(/<[^>]+>/g, "").replace(/&nbsp;/gi, "").trim();
}

// Per-section visual: image (or stacked images) shown beside the copy on
// desktop, between heading and body on mobile (see mobile-image-placement rule).
type GuideVisual = { src: string; alt: string }[];

const SECTION_VISUALS: Record<string, GuideVisual> = {
  overview: [{ src: builderOverview.url, alt: "The Message Builder workspace — Assistant on the left, manuscript on the right" }],
  "seven-movements": [{ src: sevenMovements.url, alt: "The seven-section message outline" }],
  "six-styles": [{ src: preachingStyles.url, alt: "The preaching-style picker open in the Message Builder" }],
  "manuscript-pulpit": [
    { src: manuscriptImg.url, alt: "The Preach Editor — your message as one continuous document" },
    { src: pulpitMode.url, alt: "Pulpit Mode — full-screen teleprompter for the pulpit" },
  ],
  "where-it-goes": [{ src: mySermonsImg.url, alt: "The My Sermons list" }],
};

function SectionVisual({ images, className = "" }: { images: GuideVisual; className?: string }) {
  return (
    <div className={`space-y-3 ${className}`}>
      {images.map((img) => (
        <div
          key={img.src}
          className="overflow-hidden rounded-xl border border-accent/15 bg-background/40"
          style={{ boxShadow: "0 10px 28px -20px hsl(var(--gold) / 0.25)" }}
        >
          <img src={img.src} alt={img.alt} className="w-full h-auto block" loading="lazy" />
        </div>
      ))}
    </div>
  );
}

// Guide prose on the app's standard (navy) surface. The Tailwind Typography
// plugin isn't registered, so `prose-*` variants are no-ops — we style child tags
// via arbitrary `[&_tag]:` variants using the app's semantic tokens.
function GuideProse({ html }: { html: string }) {
  return (
    <div
      className={[
        "max-w-none text-sm leading-relaxed text-muted-foreground",
        "[&_p]:text-muted-foreground [&_p]:my-3",
        "[&_h1]:text-foreground [&_h2]:text-foreground [&_h3]:text-foreground [&_h4]:text-foreground",
        "[&_h1]:font-display [&_h2]:font-display [&_h3]:font-display",
        "[&_strong]:text-foreground [&_strong]:font-semibold",
        "[&_em]:text-foreground/90",
        "[&_a]:text-accent hover:[&_a]:text-accent/80 [&_a]:underline",
        "[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-3",
        "[&_li]:text-muted-foreground [&_li]:my-1.5 [&_li]:marker:text-accent/70",
        "[&_blockquote]:border-l-2 [&_blockquote]:border-accent/50 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-muted-foreground [&_blockquote]:my-3",
        "[&_code]:text-accent [&_code]:bg-accent/10 [&_code]:px-1 [&_code]:rounded",
        "[&_hr]:border-border [&_hr]:my-4",
      ].join(" ")}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export default function MessageBuilderGettingStarted() {
  const { sections } = useMessageBuilderGuide();
  const byKey = new Map(sections.map((r) => [r.section_key, r]));

  return (
    <div className="max-w-[980px] mx-auto px-4 py-6 space-y-8 animate-fade-in">
      <BackButton className="mb-2" />

      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 text-accent shrink-0">
            <Sparkles className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.2em] text-accent/70 font-medium">
              Message Builder
            </p>
            <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground leading-tight">
              Getting Started
            </h1>
          </div>
        </div>
        <p className="text-muted-foreground text-sm md:text-base max-w-2xl">
          How the Message Builder works — from your first burden to the pulpit. Come back anytime.
        </p>
      </div>

      {/* Sections */}
      <div className="space-y-5">
        {MESSAGE_GUIDE_SECTIONS.map((sec, i) => {
          const row = byKey.get(sec.key);
          // Admin's published, non-empty edit overrides the built-in default.
          const html = row?.is_published && hasHtml(row?.body_html) ? (row!.body_html as string) : sec.defaultHtml;
          const title = row?.is_published && row?.title?.trim() ? row.title : sec.title;
          const Icon = sec.icon;
          const visuals = SECTION_VISUALS[sec.key];
          const hasVisual = !!visuals?.length;

          return (
            <section
              key={sec.key}
              className="relative overflow-hidden rounded-[1.5rem] border border-accent/20 bg-card p-6 md:p-7"
              style={{
                boxShadow:
                  "0 18px 44px -26px hsl(var(--gold) / 0.18), inset 0 1px 0 hsl(var(--foreground) / 0.03)",
              }}
            >
              <div
                className="pointer-events-none absolute inset-0"
                style={{ background: "linear-gradient(180deg, hsl(var(--gold) / 0.05) 0%, transparent 55%)" }}
              />
              <div className="relative">
                {/* Heading row (always full-width) */}
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/15 text-accent shrink-0">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] tabular-nums font-semibold text-accent/50">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h2 className="font-display text-xl md:text-2xl text-foreground leading-tight">{title}</h2>
                  </div>
                </div>

                {hasVisual ? (
                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8 items-start">
                    {/* Mobile-only image: between heading and body */}
                    <SectionVisual images={visuals} className="lg:hidden" />
                    {/* Text column */}
                    <div className="lg:col-span-3 min-w-0">
                      <GuideProse html={html} />
                    </div>
                    {/* Desktop-only image column */}
                    <div className="hidden lg:block lg:col-span-2 min-w-0">
                      <SectionVisual images={visuals} />
                    </div>
                  </div>
                ) : (
                  <GuideProse html={html} />
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

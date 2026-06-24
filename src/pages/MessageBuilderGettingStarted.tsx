import { useEffect, useState } from "react";
import { Sparkles, X, Expand } from "lucide-react";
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

// Guide prose on the app's standard (navy) surface.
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

// Image panel — sits beside the card as its own section block. Click to expand.
function VisualPanel({ images, onExpand }: { images: GuideVisual; onExpand: (src: string, alt: string) => void }) {
  return (
    <div className="space-y-5">
      {images.map((img) => (
        <button
          key={img.src}
          type="button"
          onClick={() => onExpand(img.src, img.alt)}
          className="group relative block w-full overflow-hidden rounded-2xl border border-accent/20 bg-card cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-accent/60"
          style={{
            boxShadow: "0 18px 44px -26px hsl(var(--gold) / 0.22), inset 0 1px 0 hsl(var(--foreground) / 0.03)",
          }}
          aria-label={`Expand image: ${img.alt}`}
        >
          <img src={img.src} alt={img.alt} className="w-full h-auto block" loading="lazy" />
          <span className="pointer-events-none absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-lg bg-background/70 text-foreground/90 backdrop-blur-sm border border-accent/25 opacity-0 group-hover:opacity-100 transition-opacity">
            <Expand className="h-4 w-4" />
          </span>
        </button>
      ))}
    </div>
  );
}

// Lightbox — full-viewport overlay with the image at native scale.
function Lightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-background/90 backdrop-blur-sm p-4 md:p-10 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={alt}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-xl bg-card border border-accent/30 text-foreground hover:bg-accent/15 transition-colors"
        aria-label="Close"
      >
        <X className="h-5 w-5" />
      </button>
      <img
        src={src}
        alt={alt}
        className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
}

export default function MessageBuilderGettingStarted() {
  const { sections } = useMessageBuilderGuide();
  const byKey = new Map(sections.map((r) => [r.section_key, r]));
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-6 space-y-8 animate-fade-in">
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
      <div className="space-y-8">
        {MESSAGE_GUIDE_SECTIONS.map((sec, i) => {
          const row = byKey.get(sec.key);
          const html = row?.is_published && hasHtml(row?.body_html) ? (row!.body_html as string) : sec.defaultHtml;
          const title = row?.is_published && row?.title?.trim() ? row.title : sec.title;
          const Icon = sec.icon;
          const visuals = SECTION_VISUALS[sec.key];
          const hasVisual = !!visuals?.length;

          const card = (
            <section
              className="relative overflow-hidden rounded-[1.5rem] border border-accent/20 bg-card p-6 md:p-7 h-full"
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
                <GuideProse html={html} />
              </div>
            </section>
          );

          if (!hasVisual) {
            return <div key={sec.key}>{card}</div>;
          }

          return (
            <div
              key={sec.key}
              className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start"
            >
              <div className="min-w-0">{card}</div>
              <div className="min-w-0">
                <VisualPanel
                  images={visuals}
                  onExpand={(src, alt) => setLightbox({ src, alt })}
                />
              </div>
            </div>
          );
        })}
      </div>

      {lightbox && (
        <Lightbox src={lightbox.src} alt={lightbox.alt} onClose={() => setLightbox(null)} />
      )}
    </div>
  );
}

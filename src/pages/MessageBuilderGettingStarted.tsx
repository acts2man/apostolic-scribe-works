import { useState } from "react";
import { ImageOff, Maximize2 } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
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
        "mos-guide-prose max-w-none",
        "[&_p]:my-3",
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

// Figures.
//
// These screenshots are referenced through Lovable asset manifests whose url is
// a platform path (/__l5e/assets-v1/...). Netlify has no such route, and the
// SPA catch-all rewrites it to index.html with a 200, so the browser receives
// HTML where it expected a PNG and renders a broken image. Nothing in the repo
// can fix that — the bytes live on Lovable's storage, not here — so the panel
// fails to a readable placeholder instead of a broken frame, and the images
// come back as soon as the files are committed under src/assets/mb-guide/.
function Figure({ img, onOpen }: { img: { src: string; alt: string }; onOpen: () => void }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <figure className="mos-ui-figure">
        <div className="mos-ui-figure-missing">
          <ImageOff />
          <span>This screenshot isn't available yet.</span>
        </div>
        <figcaption>{img.alt}</figcaption>
      </figure>
    );
  }

  return (
    <figure className="mos-ui-figure">
      <button type="button" onClick={onOpen} className="group relative block w-full" aria-label={`Enlarge: ${img.alt}`}>
        <img src={img.src} alt={img.alt} loading="lazy" onError={() => setFailed(true)} />
        <span className="absolute inset-0 grid place-items-center bg-[#10131b]/0 group-hover:bg-[#10131b]/35 transition-colors">
          <span className="opacity-0 group-hover:opacity-100 transition-opacity rounded-full bg-white/95 p-2.5 shadow-lg">
            <Maximize2 className="h-4 w-4 text-[#2b3039]" />
          </span>
        </span>
      </button>
      <figcaption>{img.alt}</figcaption>
    </figure>
  );
}

function VisualPanel({ images }: { images: GuideVisual }) {
  // A click used to scale the image to 1.5x in place, which overflowed its
  // column and covered the prose beside it. It opens full-size instead.
  const [zoomed, setZoomed] = useState<{ src: string; alt: string } | null>(null);

  return (
    <div className="space-y-4">
      {images.map((img) => (
        <Figure key={img.src} img={img} onOpen={() => setZoomed(img)} />
      ))}
      <Dialog open={!!zoomed} onOpenChange={(o) => !o && setZoomed(null)}>
        <DialogContent className="max-w-5xl p-2">
          {zoomed && <img src={zoomed.src} alt={zoomed.alt} className="w-full h-auto rounded-lg" />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function MessageBuilderGettingStarted() {
  const { sections } = useMessageBuilderGuide();
  const byKey = new Map(sections.map((r) => [r.section_key, r]));


  return (
    <div className="mos-ui max-w-[1280px] mx-auto space-y-10">
      <BackButton className="mb-2" />

      <section className="mos-ui-hero">
        <p className="mos-eyebrow">Message Builder</p>
        <h2>From the <em>burden</em> on your heart to the pulpit</h2>
        <p className="mos-ui-hero-lede">
          How the builder works, start to finish — what each step is for, and what it gives you back.
          Nothing here expires; come back whenever you want it.
        </p>
        <div className="mos-ui-stats">
          <div className="mos-ui-stats-item">
            <strong>{MESSAGE_GUIDE_SECTIONS.length}</strong>
            <span>Steps</span>
          </div>
          <div className="mos-ui-stats-item">
            <strong>7</strong>
            <span>Message sections</span>
          </div>
          <div className="mos-ui-stats-item">
            <strong>10</strong>
            <span>Messages teaching you</span>
          </div>
        </div>
      </section>

      <div className="space-y-12">
        {MESSAGE_GUIDE_SECTIONS.map((sec, i) => {
          const row = byKey.get(sec.key);
          const html = row?.is_published && hasHtml(row?.body_html) ? (row!.body_html as string) : sec.defaultHtml;
          const title = row?.is_published && row?.title?.trim() ? row.title : sec.title;
          const Icon = sec.icon;
          const visuals = SECTION_VISUALS[sec.key];
          const hasVisual = !!visuals?.length;

          const body = (
            <div className="mos-guide-step">
              <div className="mos-guide-step-head">
                <span className="mos-guide-step-no">{String(i + 1).padStart(2, "0")}</span>
                <span className="mos-icon"><Icon /></span>
                <h2>{title}</h2>
              </div>
              <GuideProse html={html} />
            </div>
          );

          if (!hasVisual) {
            return <section key={sec.key} className="mos-ui-card mos-guide-card">{body}</section>;
          }

          return (
            <section key={sec.key} className="mos-guide-split">
              <div className="mos-ui-card mos-guide-card">{body}</div>
              <VisualPanel images={visuals} />
            </section>
          );
        })}
      </div>
    </div>
  );
}

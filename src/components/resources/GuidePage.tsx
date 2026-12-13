import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ImageOff, Maximize2 } from "lucide-react";
import { BackPill } from "@/components/resources/BackPill";
import { Sheet } from "@/components/resources/Sheet";
import "@/styles/app/guide.css";

export type GuideFigure = { src: string; alt: string };
export type GuideStep = { key: string; title: string; html: string; figures?: GuideFigure[] };

// Figures.
//
// The Message Builder's screenshots are referenced through Lovable asset
// manifests whose url is a platform path (/__l5e/assets-v1/...). Netlify has no
// such route, and the SPA catch-all rewrites it to index.html with a 200, so the
// browser receives HTML where it expected a PNG and renders a broken image.
// Nothing in the repo can fix that — the bytes live on Lovable's storage, not
// here — so a figure fails to a readable placeholder instead of a broken frame,
// and the images come back as soon as the files are committed under
// src/assets/mb-guide/.
function Figure({ img, onOpen }: { img: GuideFigure; onOpen: () => void }) {
  const [failed, setFailed] = useState(false);
  return (
    <figure className="mx-gfig">
      {failed ? (
        <div className="mx-missing"><ImageOff /><span>This screenshot isn’t available yet.</span></div>
      ) : (
        <button type="button" onClick={onOpen} aria-label={`Enlarge: ${img.alt}`}>
          <img src={img.src} alt={img.alt} loading="lazy" onError={() => setFailed(true)} />
          <span className="mx-zoom"><Maximize2 /></span>
        </button>
      )}
      <figcaption>{img.alt}</figcaption>
    </figure>
  );
}

/**
 * The Getting Started layout: a heading, three figures, then numbered steps —
 * each with its prose and, where it has one, a screenshot that opens full size.
 * Both guides use it; what they say comes from the page that renders it.
 */
export function GuidePage({ eyebrow, title, lede, stats, steps, endLine, endLabel, endTo }: {
  eyebrow: string;
  title: ReactNode;
  lede: string;
  stats: [ReactNode, string][];
  steps: GuideStep[];
  endLine: string;
  endLabel: string;
  endTo: string;
}) {
  // A picture opens in a sheet at full size. (It once scaled up in place, which
  // overflowed its column and covered the prose beside it.)
  const [zoomed, setZoomed] = useState<GuideFigure | null>(null);

  return (
    <div className="mx mx-main">
      <div className="mx-ecol mx-enter mos-pages-guide">
        <div>
          <BackPill />
          <p className="mx-eyebrow">{eyebrow}</p>
          <h1 className="mx-v">{title}</h1>
          <p className="mx-lede">{lede}</p>
          <div className="mx-gstats">
            {stats.map(([n, label]) => <div key={label}><strong>{n}</strong><span>{label}</span></div>)}
          </div>
        </div>
        <div>
          {steps.map((step, i) => {
            const figures = step.figures ?? [];
            return (
              <section key={step.key} id={`g-${step.key}`} className={`mx-gstep${figures.length ? "" : " mx-solo"}`}>
                <div>
                  <div className="mx-gstep-h"><span className="mx-n">{String(i + 1).padStart(2, "0")}</span><h2>{step.title}</h2></div>
                  <div className="mx-gprose" dangerouslySetInnerHTML={{ __html: step.html }} />
                </div>
                {figures.length > 0 && (
                  <div className="mx-gfigs">
                    {figures.map((img) => <Figure key={img.src} img={img} onOpen={() => setZoomed(img)} />)}
                  </div>
                )}
              </section>
            );
          })}
          <div className="mx-gend">
            <p>{endLine}</p>
            <Link to={endTo} className="mx-btn mx-lamp">{endLabel} <ArrowRight /></Link>
          </div>
        </div>
      </div>

      <Sheet open={!!zoomed} onClose={() => setZoomed(null)} wide label={zoomed?.alt ?? "Screenshot"} eyebrow="Getting started" title={<span className="mos-pages-zoomtitle">{zoomed?.alt}</span>}>
        {zoomed && <img src={zoomed.src} alt={zoomed.alt} />}
      </Sheet>
    </div>
  );
}

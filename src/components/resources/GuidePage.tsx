import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ImageOff, Maximize2 } from "lucide-react";
import { BackPill } from "@/components/resources/BackPill";
import { Sheet } from "@/components/resources/Sheet";
import "@/styles/app/guide.css";

export type GuideFigure = { src: string; phone?: string; alt: string };

// The preview shows the phone snapshot below 640px and the wide one above it.
function useNarrow() {
  const q = "(max-width: 639px)";
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setNarrow(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return narrow;
}

const srcOf = (img: GuideFigure, narrow: boolean) => (narrow && img.phone ? img.phone : img.src);
/** A tutorial video in a step, shown where its screenshots would be (Study → Getting started, 2026-12-16).
 *  It loads only when played (preload none, with the title card as poster); captions are offered as a track. */
export type GuideVideo = { src: string; poster: string; captions?: string; title: string; note?: string };
export type GuideStep = { key: string; title: string; html: string; figures?: GuideFigure[]; video?: GuideVideo };

function Video({ v }: { v: GuideVideo }) {
  return (
    <figure className="mx-gfig mos-guide-vid">
      <div className="mos-guide-vframe">
        <video controls playsInline preload="none" poster={v.poster} aria-label={v.title}>
          <source src={v.src} type="video/mp4" />
          {v.captions && <track kind="captions" src={v.captions} srcLang="en" label="English" />}
        </video>
      </div>
      {v.note && <figcaption>{v.note}</figcaption>}
    </figure>
  );
}

// Figures. The snapshots are bundled from src/assets/guide/ (see
// src/lib/guideFigures.ts). If one ever fails to load, it falls back to a
// readable placeholder instead of a broken frame.
function Figure({ img, narrow, onOpen }: { img: GuideFigure; narrow: boolean; onOpen: () => void }) {
  const [failed, setFailed] = useState(false);
  const src = srcOf(img, narrow);
  useEffect(() => setFailed(false), [src]);
  return (
    <figure className={`mx-gfig${narrow && img.phone ? " mx-ph" : ""}`}>
      {failed ? (
        <div className="mx-missing"><ImageOff /><span>This screenshot isn’t available yet.</span></div>
      ) : (
        <button type="button" onClick={onOpen} aria-label={`Enlarge: ${img.alt}`}>
          <img src={src} alt={img.alt} loading="lazy" onError={() => setFailed(true)} />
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
  const narrow = useNarrow();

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
            const media = figures.length > 0 || !!step.video;
            return (
              <section key={step.key} id={`g-${step.key}`} className={`mx-gstep${media ? "" : " mx-solo"}`}>
                <div>
                  <div className="mx-gstep-h"><span className="mx-n">{String(i + 1).padStart(2, "0")}</span><h2>{step.title}</h2></div>
                  <div className="mx-gprose" dangerouslySetInnerHTML={{ __html: step.html }} />
                </div>
                {media && (
                  <div className="mx-gfigs">
                    {step.video && <Video v={step.video} />}
                    {figures.map((img) => <Figure key={img.src} img={img} narrow={narrow} onOpen={() => setZoomed(img)} />)}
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
        {zoomed && <img src={srcOf(zoomed, narrow)} alt={zoomed.alt} />}
      </Sheet>
    </div>
  );
}

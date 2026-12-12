import { useMemo, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { X } from "lucide-react";
import {
  PLACES, WATER, RIVERS, SCENES, sceneFor, type MapScene, type RegionId,
} from "@/data/bibleGeography";

import levantLand from "@/data/maps/levant.json";
import nearEastLand from "@/data/maps/near-east.json";
import mediterraneanLand from "@/data/maps/mediterranean.json";

const LAND: Record<RegionId, unknown> = {
  levant: levantLand,
  "near-east": nearEastLand,
  mediterranean: mediterraneanLand,
};

const VIEW = { w: 920, h: 640 };

interface Props {
  open: boolean;
  onClose: () => void;
  book: string;
  chapter: number;
}

export default function BibleMapPanel({ open, onClose, book, chapter }: Props) {
  const suggested = useMemo(() => sceneFor(book, chapter), [book, chapter]);
  const [overrideId, setOverrideId] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  // The chapter's own map wins whenever the reader moves, unless they have
  // deliberately picked another one.
  const scene: MapScene = useMemo(
    () => SCENES.find(s => s.id === overrideId) ?? suggested,
    [overrideId, suggested],
  );

  const { pathFor, project } = useMemo(() => {
    const [w, south, e, n] = scene.frame;
    // Fit the scene's frame, not the places: fitting to points alone framed the
    // Gospel scene on a narrow strip and left the clip edge of the land sheet
    // showing as a dead-straight coastline.
    // Corner POINTS, not a polygon. d3-geo reads polygons spherically, and a
    // ring wound the other way is the whole globe minus the rectangle — which
    // fit the entire earth into the canvas and collapsed the map to a speck.
    // Points have no winding, so the bounds are unambiguous.
    const frame = {
      type: "MultiPoint" as const,
      coordinates: [[w, south], [e, south], [e, n], [w, n]],
    };
    const proj = geoMercator().fitSize([VIEW.w, VIEW.h], frame);
    const p = geoPath(proj);
    return {
      pathFor: (g: unknown) => p(g as never) ?? "",
      project: (c: [number, number]) => proj(c) ?? [0, 0],
    };
  }, [scene]);

  const land = LAND[scene.region];

  /**
   * Labels, de-collided.
   *
   * Every name used to be drawn to the right of its dot, so Capernaum sat on
   * Bethsaida and Bethany sat on Jerusalem — exactly the places a reader most
   * wants to tell apart. Majors are placed first and keep the best position;
   * each later label takes the first candidate offset that does not overlap
   * one already placed.
   */
  const laid = useMemo(() => {
    const CAND: [number, number, "start" | "end"][] = [
      [8, 4, "start"], [-8, 4, "end"],
      [8, -7, "start"], [-8, -7, "end"],
      [8, 15, "start"], [-8, 15, "end"],
      [8, -18, "start"], [-8, -18, "end"],
      [8, 26, "start"], [-8, 26, "end"],
      [0, -14, "start"], [0, 22, "start"],
    ];
    const boxes: [number, number, number, number][] = [];
    const hit = (a: [number, number, number, number]) =>
      boxes.some(b => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);

    const ordered = scene.places
      .map(id => PLACES[id])
      .filter(Boolean)
      .sort((a, b) => Number(!!b.major) - Number(!!a.major));

    // Seed with every obstacle BEFORE placing any text: all the dots, and the
    // water labels. Adding each dot only after its own label meant an early
    // name could be placed straight through a dot that had not been registered
    // yet — which is how Nazareth ended up written across Tiberias.
    for (const place of ordered) {
      const [x, y] = project(place.at);
      const r = place.major ? 6 : 4.5;
      boxes.push([x - r, y - r, x + r, y + r]);
    }
    for (const w of WATER) {
      const [x, y] = project(w.labelAt ?? w.ring[0]);
      const half = (w.name.length * 5.4) / 2;
      boxes.push([x - half, y - 9, x + half, y + 4]);
    }

    return ordered.map(place => {
      const [x, y] = project(place.at);
      const wpx = place.name.length * (place.major ? 7.4 : 6.6) + 6;
      const h = 14;
      const boxFor = (c: [number, number, "start" | "end"]): [number, number, number, number] => {
        const left = c[2] === "start" ? x + c[0] : x + c[0] - wpx;
        return [left, y + c[1] - h, left + wpx, y + c[1]];
      };
      // How much of this box is already covered, so a crowded map degrades to
      // the least-bad position instead of slamming the last candidate down on
      // top of whatever is there.
      const overlap = (a: [number, number, number, number]) =>
        boxes.reduce((sum, b) => {
          const ox = Math.min(a[2], b[2]) - Math.max(a[0], b[0]);
          const oy = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
          return sum + (ox > 0 && oy > 0 ? ox * oy : 0);
        }, 0);

      let chosen = CAND[0];
      let best = Infinity;
      for (const c of CAND) {
        const o = overlap(boxFor(c));
        if (o === 0) { chosen = c; best = 0; break; }
        if (o < best) { best = o; chosen = c; }
      }
      boxes.push(boxFor(chosen));
      return { place, x, y, dx: chosen[0], dy: chosen[1], anchor: chosen[2] };
    });
  }, [scene, project]);

  return (
    <Sheet open={open} onOpenChange={o => !o && onClose()}>
      <SheetContent side="bottom" className="mos-map-sheet p-0 border-0">
        <div className="mos-map-head">
          <div className="min-w-0">
            <p className="mos-eyebrow">Where this happens</p>
            <h2>{scene.title}</h2>
            <p className="mos-map-blurb">{scene.blurb}</p>
          </div>
          <button onClick={onClose} className="mos-map-close" aria-label="Close map">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mos-map-scenes">
          {SCENES.map(s => (
            <button
              key={s.id}
              onClick={() => setOverrideId(s.id === suggested.id ? null : s.id)}
              data-on={s.id === scene.id}
              className="mos-map-scene"
            >
              {s.title.replace(/ in the time of Jesus$/, "")}
              {s.id === suggested.id && <span className="mos-map-here">{book} {chapter}</span>}
            </button>
          ))}
        </div>

        <div className="mos-map-canvas">
          <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} role="img" aria-label={scene.title}>
            <rect width={VIEW.w} height={VIEW.h} className="mos-map-sea" />
            <path d={pathFor(land)} className="mos-map-land" />

            {WATER.map(w => {
              const d = pathFor({ type: "Polygon", coordinates: [[...w.ring, w.ring[0]]] });
              if (!d) return null;
              const [lx, ly] = project(w.labelAt ?? w.ring[0]);
              return (
                <g key={w.id}>
                  <path d={d} className="mos-map-water" />
                  <text x={lx} y={ly} className="mos-map-water-label">{w.name}</text>
                </g>
              );
            })}

            {RIVERS.map(r => (
              <path
                key={r.id}
                d={pathFor({ type: "LineString", coordinates: r.path })}
                className="mos-map-river"
              />
            ))}

            {laid.map(({ place, x, y, dx, dy, anchor }) => {
              const on = hovered === place.id;
              return (
                <g
                  key={place.id}
                  className="mos-map-pin"
                  data-major={place.major || undefined}
                  onMouseEnter={() => setHovered(place.id)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <circle cx={x} cy={y} r={place.major ? 5 : 3.5} />
                  <text x={x + dx} y={y + dy} textAnchor={anchor}>{place.name}</text>
                  {on && place.note && (
                    <text x={x + dx} y={y + dy + 15} textAnchor={anchor} className="mos-map-note">
                      {place.note}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        <p className="mos-map-foot">
          Coastlines are Natural Earth data. The Sea of Galilee, the Dead Sea and the Jordan are
          traced by hand and accurate to about a kilometre — enough to see where things sit in
          relation to each other, not enough to measure by.
        </p>
      </SheetContent>
    </Sheet>
  );
}

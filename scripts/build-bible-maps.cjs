#!/usr/bin/env node
/**
 * Builds the base-map outlines used by the Bible Reader's map panel.
 *
 * Natural Earth land (via the world-atlas package) is 3 MB — far too much to
 * ship — and almost all of it is coastline nowhere near the biblical world.
 * This clips it to a handful of named regions with Sutherland–Hodgman and
 * writes one small GeoJSON per region into src/data/maps/.
 *
 * Run with: node scripts/build-bible-maps.cjs
 */
const fs = require("fs");
const path = require("path");
const { feature } = require("topojson-client");

const REGIONS = {
  // [west, south, east, north]
  // Each sheet is cut WIDER than the scene frames that use it. The clipped
  // edge is a straight line, and the land path is stroked, so an edge inside
  // the viewport draws as a dead-straight coastline across the desert.
  levant: [31.8, 29.4, 39.4, 35.2],
  "near-east": [25.5, 23.0, 53.0, 45.0],
  mediterranean: [6.0, 25.5, 46.0, 49.0],
};

/** Sutherland–Hodgman clip of one ring against a half-plane of the rectangle. */
function clipEdge(ring, inside, intersect) {
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const cur = ring[i];
    const prev = ring[(i + ring.length - 1) % ring.length];
    const curIn = inside(cur);
    const prevIn = inside(prev);
    if (curIn) {
      if (!prevIn) out.push(intersect(prev, cur));
      out.push(cur);
    } else if (prevIn) {
      out.push(intersect(prev, cur));
    }
  }
  return out;
}

function clipRing(ring, [w, s, e, n]) {
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  let r = ring;
  r = clipEdge(r, p => p[0] >= w, (a, b) => lerp(a, b, (w - a[0]) / (b[0] - a[0])));
  if (!r.length) return r;
  r = clipEdge(r, p => p[0] <= e, (a, b) => lerp(a, b, (e - a[0]) / (b[0] - a[0])));
  if (!r.length) return r;
  r = clipEdge(r, p => p[1] >= s, (a, b) => lerp(a, b, (s - a[1]) / (b[1] - a[1])));
  if (!r.length) return r;
  r = clipEdge(r, p => p[1] <= n, (a, b) => lerp(a, b, (n - a[1]) / (b[1] - a[1])));
  return r;
}

const round = (v, dp) => Number(v.toFixed(dp));

function build(name, bbox, topo) {
  const land = feature(topo, topo.objects.land);
  const polys = [];
  for (const f of land.features) {
    const geoms = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const poly of geoms) {
      const rings = poly.map(r => clipRing(r, bbox)).filter(r => r.length >= 4);
      const dp = name === "mediterranean" ? 2 : 3;
      if (rings.length) polys.push(rings.map(r => r.map(p => [round(p[0], dp), round(p[1], dp)])));
    }
  }
  const out = {
    type: "Feature",
    properties: { region: name, bbox },
    geometry: { type: "MultiPolygon", coordinates: polys },
  };
  const file = path.join(__dirname, "..", "src", "data", "maps", `${name}.json`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(out));
  const pts = polys.reduce((n, p) => n + p.reduce((m, r) => m + r.length, 0), 0);
  console.log(`${name.padEnd(15)} ${polys.length} polygons, ${pts} points, ${(fs.statSync(file).size / 1024).toFixed(1)} KB`);
}

const topo = require("world-atlas/land-10m.json");
for (const [name, bbox] of Object.entries(REGIONS)) build(name, bbox, topo);

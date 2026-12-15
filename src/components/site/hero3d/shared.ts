import * as THREE from "three";

/*
 * Shared pieces for the three home-page hero concepts (preview, 2026-12-15):
 * renderer + loop that pauses off-screen, drag-to-turn, the bent open-book spread,
 * page textures drawn with real KJV text, and a soft glow sprite.
 */

export const C = {
  lamp: new THREE.Color("#c9aa71"),
  lamp2: new THREE.Color("#e6cf9c"),
  cream: new THREE.Color("#f0e2bc"),
  blue: new THREE.Color("#96afd6"),
  ink: new THREE.Color("#0e131a"),
};

export type MountOpts = { el: HTMLElement; overlay: HTMLElement; reduce: boolean; small: boolean };
export type Mounted = { dispose: () => void };

export function makeStage(el: HTMLElement, small: boolean, fov = 30) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.05, 100);
  const size = { w: 1, h: 1 };
  const listeners: (() => void)[] = [];
  const resize = () => {
    const r = el.getBoundingClientRect();
    size.w = Math.max(1, r.width); size.h = Math.max(1, r.height);
    renderer.setSize(size.w, size.h, false);
    camera.aspect = size.w / size.h; camera.updateProjectionMatrix();
    listeners.forEach((f) => f());
  };
  resize();
  const ro = new ResizeObserver(resize); ro.observe(el);
  return {
    renderer, scene, camera, size, onResize: (f: () => void) => listeners.push(f),
    /** World point → CSS pixels inside el; z > 1 means behind the camera. */
    project(v: THREE.Vector3, out = { x: 0, y: 0, behind: false }) {
      const p = v.clone().project(camera);
      out.x = (p.x * 0.5 + 0.5) * size.w; out.y = (-p.y * 0.5 + 0.5) * size.h; out.behind = p.z > 1;
      return out;
    },
    dispose() {
      ro.disconnect();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        mats.forEach((mat) => { Object.values(mat).forEach((v) => (v as THREE.Texture)?.isTexture && (v as THREE.Texture).dispose()); mat.dispose(); });
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

/** requestAnimationFrame loop that stops while the stage is off-screen or the tab is hidden.
 *  With reduced motion it draws one still frame at `settle` seconds (and again on kick). */
export function runLoop(el: HTMLElement, reduce: boolean, settle: number, frame: (t: number, dt: number) => void) {
  let raf = 0, visible = true, last = performance.now(), t = reduce ? settle : 0, alive = true;
  const tick = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    if (!reduce) t += dt;
    frame(t, reduce ? 0 : dt);
    if (alive && visible && !document.hidden && !reduce) raf = requestAnimationFrame(tick);
  };
  const kick = () => { if (alive && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }, { rootMargin: "120px" });
  io.observe(el);
  const onVis = () => { if (!document.hidden) kick(); };
  document.addEventListener("visibilitychange", onVis);
  kick();
  return { kick, stop() { alive = false; cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", onVis); } };
}

/** Drag to turn (sideways on touch, so the page still scrolls), drifting back to a slow sway when left alone. */
export function makeOrbit(el: HTMLElement, o: { yaw: number; pitch: number; yawRange: number; pitchRange: number; sway?: number }, onInput?: () => void) {
  const s = { yaw: o.yaw, pitch: o.pitch, ty: o.yaw, tp: o.pitch, idle: 99, px: 0.5, py: 0.5, inside: false, dragging: false };
  let sx = 0, sy = 0, sYaw = 0, sPitch = 0, id = -1;
  el.style.touchAction = "pan-y";
  const rect = () => el.getBoundingClientRect();
  const down = (e: PointerEvent) => { id = e.pointerId; sx = e.clientX; sy = e.clientY; sYaw = s.ty; sPitch = s.tp; s.dragging = true; s.idle = 0; el.classList.add("grab"); };
  const move = (e: PointerEvent) => {
    const r = rect(); s.px = (e.clientX - r.left) / r.width; s.py = (e.clientY - r.top) / r.height; s.inside = true;
    if (s.dragging && e.pointerId === id) {
      s.ty = clamp(sYaw + (e.clientX - sx) * 0.006, o.yaw - o.yawRange, o.yaw + o.yawRange);
      if (e.pointerType === "mouse") s.tp = clamp(sPitch + (e.clientY - sy) * 0.004, o.pitch - o.pitchRange, o.pitch + o.pitchRange);
      s.idle = 0;
    }
    onInput?.();
  };
  const up = () => { s.dragging = false; id = -1; el.classList.remove("grab"); };
  const leave = () => { s.inside = false; up(); onInput?.(); };
  el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.addEventListener("pointerleave", leave);
  return {
    s,
    update(t: number, dt: number) {
      s.idle += dt;
      if (!s.dragging && s.idle > 2.5) {
        const k = Math.min(1, dt * 0.6);
        s.ty += (o.yaw + Math.sin(t * 0.17) * (o.sway ?? 0.22) - s.ty) * k;
        s.tp += (o.pitch - s.tp) * k;
      }
      const k = 1 - Math.exp(-dt * 6);
      s.yaw += (s.ty - s.yaw) * k; s.pitch += (s.tp - s.pitch) * k;
    },
    dispose() {
      el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); el.removeEventListener("pointerleave", leave);
    },
  };
}

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const ease = (x: number) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);

/* ── the open book ── */

export const PAGE_W = 1.0;   // one page, spine to fore-edge
export const PAGE_D = 1.4;   // head to tail
/** Height of the page surface above the spine line, u = 0 at the spine … 1 at the fore-edge. */
export const curve = (u: number) => Math.sin(Math.min(1, u * 1.7) * Math.PI / 2) * (1 - 0.32 * u);

/** A two-page spread, bent the way an open Bible lies: down into the gutter, up, then easing to the edges. */
export function spreadGeometry(lift = 0.16, seg = 40) {
  const g = new THREE.PlaneGeometry(PAGE_W * 2, PAGE_D, seg * 2, 1);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setY(i, curve(Math.abs(p.getX(i)) / PAGE_W) * lift);
  g.computeVertexNormals();
  return g;
}

/** The outline of a spread (outer edge + gutter), for the thin gold edge on each layer. */
export function spreadOutline(lift = 0.16, seg = 40) {
  const pts: THREE.Vector3[] = [];
  const at = (x: number, z: number) => new THREE.Vector3(x, curve(Math.abs(x) / PAGE_W) * lift, z);
  for (let i = 0; i <= seg * 2; i++) pts.push(at(-PAGE_W + (i / seg) * PAGE_W, -PAGE_D / 2));
  for (let i = seg * 2; i >= 0; i--) pts.push(at(-PAGE_W + (i / seg) * PAGE_W, PAGE_D / 2));
  pts.push(pts[0].clone());
  const gut = [at(0, -PAGE_D / 2), at(0, PAGE_D / 2)];
  return { loop: new THREE.BufferGeometry().setFromPoints(pts), gutter: new THREE.BufferGeometry().setFromPoints(gut) };
}

/** A point on a spread layer: u −1 (left fore-edge) … 1 (right fore-edge), v −1 (head) … 1 (tail). */
export const spreadPoint = (u: number, v: number, lift = 0.16) => new THREE.Vector3(u * PAGE_W, curve(Math.abs(u)) * lift, v * PAGE_D / 2);

export function lineMat(color: THREE.Color, opacity: number) {
  return new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
}

/** A page layer: the text texture added on top of the dark, so it reads like light held in glass. */
export function layerMesh(tex: THREE.Texture, opacity: number, lift = 0.16) {
  const m = new THREE.Mesh(spreadGeometry(lift), new THREE.MeshBasicMaterial({
    map: tex, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  }));
  const o = spreadOutline(lift);
  const edge = new THREE.Line(o.loop, lineMat(C.lamp, Math.min(1, opacity * 1.3)));
  const gut = new THREE.Line(o.gutter, lineMat(C.lamp, opacity * 0.6));
  const g = new THREE.Group(); g.add(m, edge, gut);
  return { group: g, mesh: m, edge, gut };
}

/** The cover boards under the pages: dark glass with a gold edge. */
export function coverMesh() {
  const g = new THREE.Group();
  const geo = new THREE.BoxGeometry(PAGE_W + 0.05, 0.035, PAGE_D + 0.07);
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#1b2433"), transparent: true, opacity: 0.55, depthWrite: false });
  for (const side of [-1, 1]) {
    const b = new THREE.Mesh(geo, mat); b.position.set(side * (PAGE_W + 0.05) / 2, -0.02, 0); b.rotation.z = side * 0.07;
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), lineMat(C.lamp, 0.55)); b.add(e);
    g.add(b);
  }
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, PAGE_D + 0.07, 20, 1, true, Math.PI / 2, Math.PI), mat);
  spine.rotation.x = Math.PI / 2; spine.position.y = -0.03;
  const se = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.06, 0.06, PAGE_D + 0.07, 10, 1, true, Math.PI / 2, Math.PI)), lineMat(C.lamp, 0.25));
  spine.add(se);
  g.add(spine);
  return g;
}

/* ── glow ── */

let glowTex: THREE.Texture | null = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.18, "rgba(255,255,255,.55)"); g.addColorStop(0.5, "rgba(255,255,255,.12)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c); glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}
export function glowSprite(color: THREE.Color, scale: number, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(scale);
  return s;
}

/** Faint drifting motes around the stage. */
export function dust(count: number, spread: THREE.Vector3, center: THREE.Vector3) {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = center.x + (Math.random() - 0.5) * spread.x;
    pos[i * 3 + 1] = center.y + (Math.random() - 0.5) * spread.y;
    pos[i * 3 + 2] = center.z + (Math.random() - 0.5) * spread.z;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ map: glowTexture(), color: C.lamp2, size: 0.035, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
  const p = new THREE.Points(g, m);
  return { points: p, update(t: number) { p.rotation.y = t * 0.02; p.position.y = Math.sin(t * 0.3) * 0.03; } };
}

/* ── page textures ── */

export const SERIF = '"EB Garamond", Georgia, serif';
export const DISPLAY = '"Cormorant Garamond", Georgia, serif';
export const SANS = 'Manrope, system-ui, sans-serif';

export function canvasTexture(w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d")!;
  draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** Word-wraps text; returns the y after the last line. */
export function wrap(x: CanvasRenderingContext2D, text: string, left: number, y: number, width: number, lh: number, indent = 0) {
  const words = text.split(" ");
  let line = "", first = true;
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (x.measureText(test).width > width - (first ? indent : 0) && line) {
      x.fillText(line, left + (first ? indent : 0), y); y += lh; line = w; first = false;
    } else line = test;
  }
  if (line) { x.fillText(line, left + (first ? indent : 0), y); y += lh; }
  return y;
}

/** Verses set the way a printed KJV sets them: verse number in small gold, text in light ink. */
export function versePage(x: CanvasRenderingContext2D, left: number, top: number, width: number, head: string, chapter: string, verses: [number, string][], ink = "rgba(240,226,188,.92)") {
  x.textBaseline = "alphabetic";
  x.fillStyle = "rgba(201,170,113,.9)"; x.font = `600 22px ${SANS}`; x.letterSpacing = "6px";
  x.fillText(head, left, top); x.letterSpacing = "0px";
  x.fillStyle = "rgba(201,170,113,.45)"; x.fillRect(left, top + 18, width, 1.5);
  x.fillStyle = "rgba(230,207,156,.95)"; x.font = `500 96px ${DISPLAY}`; x.fillText(chapter, left, top + 118);
  let y = top + 70;
  x.font = `400 33px ${SERIF}`;
  for (const [n, t] of verses) {
    const indent = y < top + 140 ? 90 : 0;
    x.fillStyle = "rgba(201,170,113,.95)"; x.font = `600 20px ${SANS}`;
    x.fillText(String(n), left + indent, y - 12);
    x.fillStyle = ink; x.font = `400 33px ${SERIF}`;
    y = wrap(x, t, left, y, width, 44, indent + 26) + 8;
    if (y > 960) break;
  }
  return y;
}

/** A dark wash so each layer reads as a pane, brighter toward the fore-edges, darker in the gutter. */
export function paneWash(x: CanvasRenderingContext2D, w: number, h: number, strength = 0.07) {
  const g = x.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, `rgba(201,170,113,${strength})`); g.addColorStop(0.47, `rgba(201,170,113,${strength * 0.25})`);
  g.addColorStop(0.5, "rgba(201,170,113,0)"); g.addColorStop(0.53, `rgba(201,170,113,${strength * 0.25})`); g.addColorStop(1, `rgba(201,170,113,${strength})`);
  x.fillStyle = g; x.fillRect(0, 0, w, h);
}

export const GENESIS_1: [number, string][] = [
  [1, "In the beginning God created the heaven and the earth."],
  [2, "And the earth was without form, and void; and darkness was upon the face of the deep. And the Spirit of God moved upon the face of the waters."],
  [3, "And God said, Let there be light: and there was light."],
  [4, "And God saw the light, that it was good: and God divided the light from the darkness."],
  [5, "And God called the light Day, and the darkness he called Night. And the evening and the morning were the first day."],
];
export const JOHN_1: [number, string][] = [
  [1, "In the beginning was the Word, and the Word was with God, and the Word was God."],
  [2, "The same was in the beginning with God."],
  [3, "All things were made by him; and without him was not any thing made that was made."],
  [4, "In him was life; and the life was the light of men."],
  [5, "And the light shineth in darkness; and the darkness comprehended it not."],
];

/** Lines of faint "type" for layers deeper in the block, so the stack reads as many pages. */
export function ghostLines(x: CanvasRenderingContext2D, w: number, h: number, seed: number, alpha: number) {
  let r = seed * 9301 + 49297;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  x.fillStyle = `rgba(240,226,188,${alpha})`;
  for (const [l, rgt] of [[70, w / 2 - 50], [w / 2 + 50, w - 70]]) {
    for (let y = 110; y < h - 70; y += 30) {
      let cx = l;
      while (cx < rgt - 20) { const len = 18 + rnd() * 70; if (cx + len > rgt) break; x.fillRect(cx, y, len, 5); cx += len + 11; }
    }
  }
}

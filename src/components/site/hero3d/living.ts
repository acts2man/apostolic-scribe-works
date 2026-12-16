import * as THREE from "three";
import { ARC_PAIRS, BOOK_CHAPTERS } from "@/data/crossRefArcs";
import { C, MountOpts, Mounted, canvasTexture, clamp, coverMesh, dust, easeOut, glowSprite, layerMesh, makeOrbit, makeStage, paneWash, curve, PAGE_W, PAGE_D, runLoop } from "./shared";

/*
 * Concept 3 — The Living Word. The open Bible's pages come apart into 31,102 points of light, one for
 * every verse of the KJV (the count in kjv_strongs), in reading order: the Old Testament rises from the
 * left page, the New from the right. They settle into a slowly turning sphere, Genesis at the top and
 * Revelation at the base, so each book is a band of light. The arcs are the strongest chapter-to-chapter
 * links in the cross-reference table (the same real data as ArcField). Point at a band to light a book.
 */

// Verses per book, KJV, Genesis to Revelation (31,102 in all).
const VERSES = [1533, 1213, 859, 1288, 959, 658, 618, 85, 810, 695, 816, 719, 942, 822, 280, 406, 167, 1070, 2461, 915, 222, 117, 1292, 1364, 154, 1273, 357, 197, 73, 146, 21, 48, 105, 47, 56, 53, 38, 211, 55,
  1071, 678, 1151, 879, 1007, 433, 437, 257, 149, 155, 104, 95, 89, 47, 113, 83, 46, 25, 303, 108, 105, 61, 105, 13, 14, 25, 404];
const TOTAL = VERSES.reduce((a, b) => a + b, 0);
const OT = VERSES.slice(0, 39).reduce((a, b) => a + b, 0);
const START: number[] = []; { let a = 0; for (const v of VERSES) { START.push(a); a += v; } }
const CH_START: number[] = []; { let a = 0; for (const [, n] of BOOK_CHAPTERS) { CH_START.push(a); a += n; } }
const bookOfVerse = (k: number) => { let b = 0; while (b < 65 && START[b + 1] <= k) b++; return b; };
const bookOfChapter = (c: number) => { let b = 0; while (b < 65 && CH_START[b + 1] <= c) b++; return b; };
const FEATURED = [0, 18, 22, 42, 44, 65, 39, 26];
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const fib = (k: number, out = new THREE.Vector3()) => {
  const y = 1 - (2 * (k + 0.5)) / TOTAL, r = Math.sqrt(1 - y * y), p = k * GOLDEN;
  return out.set(Math.cos(p) * r, y, Math.sin(p) * r);
};
const fmt = (n: number) => n.toLocaleString("en-US");

const pointVert = `
uniform float uT, uYaw, uHi, uHiAmt, uPR, uSize;
uniform vec3 uCenter;
attribute vec3 aStart; attribute vec3 aEnd; attribute float aDelay, aBook, aRand, aTone;
varying vec3 vColor; varying float vA;
vec3 rotY(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c*p.x + s*p.z, p.y, -s*p.x + c*p.z); }
void main(){
  float p = clamp((uT - aDelay) / 1.7, 0.0, 1.0);
  float e = p < 0.5 ? 4.0*p*p*p : 1.0 - pow(-2.0*p + 2.0, 3.0) / 2.0;
  vec3 dir = rotY(aEnd, uYaw);
  vec3 end = dir * (1.0 + 0.012 * sin(uT * 1.3 + aRand * 40.0)) + uCenter;
  vec3 pos = mix(aStart, end, e);
  float sw = sin(e * 3.14159);
  pos.x += sw * 0.45 * sin(aRand * 31.0 + e * 4.0);
  pos.z += sw * 0.45 * cos(aRand * 17.0 + e * 4.0);
  pos.y += sw * 0.25;
  float hi = (uHi >= 0.0 && abs(aBook - uHi) < 0.5) ? uHiAmt : 0.0;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.55 + aRand * 0.9) * (1.0 + hi * 0.45) * mix(0.75, 1.0, e) * uPR / -mv.z;
  vec3 ot = vec3(0.79, 0.67, 0.44), nt = vec3(0.59, 0.69, 0.84), cream = vec3(1.0, 0.93, 0.78);
  vColor = mix(mix(ot, nt, aTone), cream, hi * 0.7);
  float facing = (viewMatrix * vec4(normalize(dir), 0.0)).z;
  float depth = mix(1.0, 0.18 + 0.82 * smoothstep(-0.5, 0.8, facing), e);
  float dim = uHi >= 0.0 ? mix(1.0 - 0.4 * uHiAmt, 1.0, hi) : 1.0;
  vA = (0.4 + 0.6 * e) * depth * dim * (0.45 + 0.55 * aRand) * (1.0 + hi * 0.5) * 0.42;
}`;
const pointFrag = `varying vec3 vColor; varying float vA;
void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard; float a = 1.0 - r * 2.0; gl_FragColor = vec4(vColor, vA * a * a); }`;

const arcVert = `attribute float along, off, bookA, bookB, kind; uniform float uHi, uHiAmt; varying float vA, vOff, vHi, vKind, vFace;
void main(){ vA = along; vOff = off; vKind = kind; vHi = (uHi >= 0.0 && (abs(bookA - uHi) < 0.5 || abs(bookB - uHi) < 0.5)) ? uHiAmt : 0.0;
  vec3 n = normalize(mat3(modelMatrix) * position);
  vFace = smoothstep(-0.45, 0.55, (viewMatrix * vec4(n, 0.0)).z);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
// Each arc draws itself in, then a soft glow travels along it; the ends taper and the far side of the sphere fades.
const arcFrag = `uniform float uT, uShow; varying float vA, vOff, vHi, vKind, vFace;
void main(){
  float drawn = smoothstep(vA - 0.08, vA, uShow * 1.35 - vOff * 0.35);
  float head = fract(uT * 0.09 + vOff * 7.0); float d = abs(vA - head); d = min(d, 1.0 - d);
  float glow = exp(-d * d * 90.0);
  float taper = sin(3.14159 * vA);
  vec3 c = vKind < 0.5 ? vec3(0.79, 0.67, 0.44) : vKind < 1.5 ? vec3(0.94, 0.89, 0.74) : vec3(0.59, 0.69, 0.84);
  float a = drawn * taper * (0.25 + 0.75 * vFace) * (0.06 + glow * 0.5 + vHi * 0.4);
  gl_FragColor = vec4(c, a); }`;

export function mount({ el, overlay, reduce, small }: MountOpts): Mounted {
  const st = makeStage(el, small, small ? 36 : 30);
  const { scene, camera } = st;
  const R = 1.02, CEN = new THREE.Vector3(0, 1.8, 0);

  // ── the book they rise from ──
  const book = new THREE.Group(); book.position.y = 0; scene.add(book);
  book.add(coverMesh());
  const pane = layerMesh(canvasTexture(700, 490, (x, w, h) => paneWash(x, w, h, 0.12)), 0.8); book.add(pane.group);

  // ── 31,102 verses ──
  const n = TOTAL;
  const aStart = new Float32Array(n * 3), aEnd = new Float32Array(n * 3), aDelay = new Float32Array(n), aBook = new Float32Array(n), aRand = new Float32Array(n), aTone = new Float32Array(n);
  const ROWS = 110, v3 = new THREE.Vector3();
  for (let k = 0, b = 0; k < n; k++) {
    while (b < 65 && START[b + 1] <= k) b++;
    const nt = k >= OT, f = nt ? (k - OT) / (n - OT) : k / OT;
    const row = Math.floor(f * ROWS), col = f * ROWS - row;
    const u = (nt ? 1 : -1) * (0.1 + col * 0.82), v = -0.88 + (row / ROWS) * 1.76;
    aStart[k * 3] = u * PAGE_W; aStart[k * 3 + 1] = curve(Math.abs(u)) * 0.16 + 0.004; aStart[k * 3 + 2] = v * PAGE_D / 2;
    fib(k, v3).multiplyScalar(R); aEnd[k * 3] = v3.x; aEnd[k * 3 + 1] = v3.y; aEnd[k * 3 + 2] = v3.z;
    aRand[k] = Math.random(); aDelay[k] = 0.25 + (k / n) * 1.7 + aRand[k] * 0.35; aBook[k] = b; aTone[k] = nt ? 1 : 0;
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute("position", new THREE.BufferAttribute(aStart, 3));
  pg.setAttribute("aStart", new THREE.BufferAttribute(aStart, 3));
  pg.setAttribute("aEnd", new THREE.BufferAttribute(aEnd, 3));
  pg.setAttribute("aDelay", new THREE.BufferAttribute(aDelay, 1));
  pg.setAttribute("aBook", new THREE.BufferAttribute(aBook, 1));
  pg.setAttribute("aRand", new THREE.BufferAttribute(aRand, 1));
  pg.setAttribute("aTone", new THREE.BufferAttribute(aTone, 1));
  const pu = { uT: { value: 0 }, uYaw: { value: 0 }, uHi: { value: -1 }, uHiAmt: { value: 0 }, uPR: { value: st.renderer.getPixelRatio() }, uSize: { value: small ? 19 : 16 }, uCenter: { value: CEN } };
  const points = new THREE.Points(pg, new THREE.ShaderMaterial({ vertexShader: pointVert, fragmentShader: pointFrag, uniforms: pu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  points.frustumCulled = false; scene.add(points);

  // ── the strongest cross-reference arcs ──
  const ARCS = ARC_PAIRS.slice(0, small ? 50 : 80), SEG = 72;
  const ap = new Float32Array(ARCS.length * SEG * 2 * 3), al = new Float32Array(ARCS.length * SEG * 2), ao = new Float32Array(al.length), aba = new Float32Array(al.length), abb = new Float32Array(al.length), ak = new Float32Array(al.length);
  const da = new THREE.Vector3(), db = new THREE.Vector3(), q = new THREE.Vector3();
  const vOfChapter = (c: number) => { const b = bookOfChapter(c); return START[b] + ((c - CH_START[b] + 0.5) / BOOK_CHAPTERS[b][1]) * VERSES[b]; };
  ARCS.forEach(([a, b], i) => {
    fib(Math.floor(vOfChapter(a)), da); fib(Math.floor(vOfChapter(b)), db);
    const ang = da.angleTo(db), off = i / ARCS.length, ba = bookOfChapter(a), bb = bookOfChapter(b);
    const kind = bb < 39 ? 0 : ba >= 39 ? 2 : 1;
    const at = (t: number) => {
      const s = Math.sin(ang) || 1;
      q.copy(da).multiplyScalar(Math.sin((1 - t) * ang) / s).addScaledVector(db, Math.sin(t * ang) / s).normalize();
      return q.multiplyScalar(R * (1.02 + (0.12 + 0.34 * (ang / Math.PI)) * Math.sin(Math.PI * t)));
    };
    for (let j = 0; j < SEG; j++) {
      for (const [e, t] of [[0, j / SEG], [1, (j + 1) / SEG]] as const) {
        const idx = (i * SEG + j) * 2 + e;
        at(t); ap[idx * 3] = q.x; ap[idx * 3 + 1] = q.y; ap[idx * 3 + 2] = q.z;
        al[idx] = t; ao[idx] = off; aba[idx] = ba; abb[idx] = bb; ak[idx] = kind;
      }
    }
  });
  const ag = new THREE.BufferGeometry();
  ag.setAttribute("position", new THREE.BufferAttribute(ap, 3)); ag.setAttribute("along", new THREE.BufferAttribute(al, 1)); ag.setAttribute("off", new THREE.BufferAttribute(ao, 1));
  ag.setAttribute("bookA", new THREE.BufferAttribute(aba, 1)); ag.setAttribute("bookB", new THREE.BufferAttribute(abb, 1)); ag.setAttribute("kind", new THREE.BufferAttribute(ak, 1));
  const au = { uT: { value: 0 }, uShow: { value: 0 }, uHi: { value: -1 }, uHiAmt: pu.uHiAmt };
  const arcs = new THREE.LineSegments(ag, new THREE.ShaderMaterial({ vertexShader: arcVert, fragmentShader: arcFrag, uniforms: au, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  arcs.position.copy(CEN); arcs.frustumCulled = false; scene.add(arcs);

  const core = glowSprite(C.lamp, R * 3.4, 0); core.position.copy(CEN); scene.add(core);
  const column = glowSprite(C.lamp2, 1, 0); column.scale.set(0.9, 2.6, 1); column.position.set(0, 0.95, 0); scene.add(column);
  const motes = dust(small ? 50 : 120, new THREE.Vector3(5, 3.6, 3), new THREE.Vector3(0, 1.4, 0)); scene.add(motes.points);

  // ── label ──
  const tag = document.createElement("div"); tag.className = "s-h3d-tag book"; overlay.appendChild(tag);
  const hint = document.createElement("div"); hint.className = "s-h3d-hint"; hint.textContent = small ? "Tap a band to find a book" : "Point at a band of light to find a book"; overlay.appendChild(hint);
  let shown = -1;
  // keep the label on the screen: on a phone the stage runs past the screen's edges (negative margins),
  // so the room on each side is measured, not assumed. Measured on resize and when the book changes.
  let padL = 8, padR = 8, tagW = 0;
  const measure = () => {
    const r = overlay.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    padL = Math.max(8, 8 - r.left); padR = Math.max(8, r.right - vw + 8); tagW = tag.offsetWidth;
  };

  const orbit = makeOrbit(el, { yaw: 0, pitch: 0.2, yawRange: 0.7, pitchRange: 0.2, sway: 0.18 }, () => loop.kick());
  const target = new THREE.Vector3(0, 1.2, 0);
  const ray = new THREE.Raycaster(), sphere = new THREE.Sphere(CEN, R), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
  const anchor = new THREE.Vector3(), right = new THREE.Vector3(), scr = { x: 0, y: 0, behind: false };
  let hiF = -1, tagX = 0, tagY = 0;

  const draw = (t: number, dt: number) => {
    orbit.update(t, dt);
    const s = orbit.s, dist = small ? 6.9 : 7.3;
    camera.position.set(Math.sin(s.yaw) * Math.cos(s.pitch), Math.sin(s.pitch), Math.cos(s.yaw) * Math.cos(s.pitch)).multiplyScalar(dist).add(target);
    camera.lookAt(target); camera.updateMatrixWorld();

    const yaw = t * 0.07;
    pu.uT.value = t; pu.uYaw.value = yaw; au.uT.value = t;
    arcs.rotation.y = yaw;
    const built = clamp((t - 2.1) / 2.4, 0, 1);
    au.uShow.value = built;
    (core.material as THREE.SpriteMaterial).opacity = 0.1 + 0.18 * easeOut((t - 1) / 2.5);
    (column.material as THREE.SpriteMaterial).opacity = 0.22 * Math.sin(clamp((t - 0.2) / 3.2, 0, 1) * Math.PI);
    (pane.mesh.material as THREE.MeshBasicMaterial).opacity = 0.8 - 0.45 * easeOut((t - 0.4) / 2.4);

    // which book: the band under the pointer, or a few in turn once the sphere has formed
    let book_ = -1;
    if (s.inside && built > 0.4) {
      ndc.set(s.px * 2 - 1, -(s.py * 2 - 1)); ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectSphere(sphere, hit)) {
        const y = clamp((hit.y - CEN.y) / R, -1, 1);
        book_ = bookOfVerse(clamp(Math.floor(((1 - y) / 2) * TOTAL), 0, TOTAL - 1));
        anchor.copy(hit);
      }
    }
    if (book_ < 0 && built > 0.9) {
      book_ = FEATURED[Math.floor((t - 4.5) / 3.4) % FEATURED.length];
      const mid = START[book_] + VERSES[book_] / 2, y = 1 - (2 * mid) / TOTAL;
      right.setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
      anchor.copy(CEN).addScaledVector(right, Math.sqrt(1 - y * y) * R).setY(CEN.y + y * R);
    }
    // a new book fades in: the old one fades out first
    if (book_ !== hiF) { pu.uHiAmt.value = Math.max(0, pu.uHiAmt.value - (dt || 1) * 6); if (pu.uHiAmt.value === 0) { hiF = book_; pu.uHi.value = book_; au.uHi.value = book_; } }
    else pu.uHiAmt.value = Math.min(1, pu.uHiAmt.value + (dt || 1) * 2.5);
    if (book_ !== shown) {
      shown = book_;
      if (book_ >= 0) tag.innerHTML = `<b>${BOOK_CHAPTERS[book_][0]}</b><span>${fmt(VERSES[book_])} verses · ${BOOK_CHAPTERS[book_][1]} chapter${BOOK_CHAPTERS[book_][1] > 1 ? "s" : ""}</span>`;
      tag.classList.toggle("on", book_ >= 0);
      measure();
    }
    if (book_ >= 0) {
      st.project(anchor, scr);
      // glide to the new place rather than jump
      const k = dt ? 1 - Math.exp(-dt * 7) : 1;
      // right of the band if it fits, else left of it, and never past either edge of the screen
      const room = st.size.w - padR - tagW;
      const want = scr.x + 14 <= room ? scr.x + 14 : scr.x - 14 - tagW;
      tagX += (clamp(want, padL, Math.max(padL, room)) - tagX) * k; tagY += (scr.y - tagY) * k;
      tag.style.transform = `translate(${tagX}px, ${tagY}px) translateY(-50%)`;
    }
    hint.classList.toggle("off", (orbit.s.idle < 2 && !reduce) || built < 0.5);
    motes.update(t);
    st.renderer.render(scene, camera);
  };
  const loop = runLoop(el, reduce, 6, draw);
  st.onResize(() => { pu.uPR.value = st.renderer.getPixelRatio(); measure(); loop.kick(); });

  return { dispose() { loop.stop(); orbit.dispose(); tag.remove(); hint.remove(); st.dispose(); } };
}

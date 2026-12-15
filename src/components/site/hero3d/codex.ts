import * as THREE from "three";
import {
  C, GENESIS_1, JOHN_1, MountOpts, Mounted, canvasTexture, clamp, coverMesh, dust, easeOut, ghostLines,
  glowSprite, layerMesh, makeOrbit, makeStage, paneWash, runLoop, spreadPoint, versePage,
} from "./shared";

/*
 * Concept 1 — The Exploded Codex. The Bible floats open; its cover and page block lift apart into
 * see-through gold-edged layers, and threads of light run between passages that the library's
 * cross-reference table really links (each pair below was checked against cross_references, 2026-12-15).
 */

const ISAIAH_53: [number, string][] = [
  [5, "But he was wounded for our transgressions, he was bruised for our iniquities: the chastisement of our peace was upon him; and with his stripes we are healed."],
  [6, "All we like sheep have gone astray; we have turned every one to his own way; and the LORD hath laid on him the iniquity of us all."],
];
const PETER_2: [number, string][] = [
  [24, "Who his own self bare our sins in his own body on the tree, that we, being dead to sins, should live unto righteousness: by whose stripes ye were healed."],
  [25, "For ye were as sheep going astray; but are now returned unto the Shepherd and Bishop of your souls."],
];

// [layer from the top, u, v] → [layer from the top, u, v], from, to. Old Testament on the left page, New on the right.
type End = [number, number, number];
const THREADS: [End, End, string, string][] = [
  [[0, -0.77, -0.63], [0, 0.23, -0.63], "Genesis 1:1", "John 1:1"],
  [[1, -0.77, -0.63], [1, 0.23, -0.63], "Isaiah 53:5", "1 Peter 2:24"],
  [[3, -0.42, 0.22], [5, 0.55, -0.12], "Psalm 22:18", "John 19:24"],
  [[2, -0.62, 0.5], [4, 0.4, 0.46], "Isaiah 7:14", "Matthew 1:23"],
  [[6, -0.22, -0.3], [1, 0.7, 0.5], "Genesis 22:8", "John 1:29"],
  [[8, -0.8, 0.1], [2, 0.3, -0.48], "Deuteronomy 6:4", "Mark 12:29"],
  [[7, -0.35, 0.62], [3, 0.76, -0.3], "Joel 2:28", "Acts 2:17"],
  [[0, 0.23, -0.63], [8, 0.62, 0.6], "John 1:1", "Revelation 19:13"],
];
const SEG = 72;

const threadVert = `attribute float along; varying float vA; void main(){ vA = along; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const threadFrag = `uniform vec3 uColor; uniform float uT, uOff, uHi, uAlpha; varying float vA;
void main(){ float head = fract(uT * 0.26 + uOff); float d = vA - head; float pulse = exp(-d * d * 260.0);
  float base = 0.16 + 0.42 * uHi; float a = uAlpha * (base + pulse * (0.9 + uHi));
  gl_FragColor = vec4(uColor * (1.0 + uHi * 0.4), a); }`;

export function mount({ el, overlay, reduce, small }: MountOpts): Mounted {
  const st = makeStage(el, small, small ? 34 : 30);
  const { scene, camera } = st;
  const N = small ? 7 : 9;

  // ── textures ──
  const TW = 1400, TH = 980;
  const top = canvasTexture(TW, TH, (x, w, h) => {
    paneWash(x, w, h, 0.08);
    versePage(x, 80, 90, 540, "GENESIS", "1", GENESIS_1);
    versePage(x, 780, 90, 540, "THE GOSPEL ACCORDING TO ST. JOHN", "1", JOHN_1);
  });
  const second = canvasTexture(TW, TH, (x, w, h) => {
    paneWash(x, w, h, 0.05);
    versePage(x, 80, 90, 540, "ISAIAH", "53", ISAIAH_53, "rgba(240,226,188,.7)");
    versePage(x, 780, 90, 540, "THE FIRST EPISTLE OF PETER", "2", PETER_2, "rgba(240,226,188,.7)");
  });
  const ghosts = [0, 1, 2].map((s) => canvasTexture(TW, TH, (x, w, h) => { paneWash(x, w, h, 0.04); ghostLines(x, w, h, s + 1, 0.3); }));

  // ── book ──
  const book = new THREE.Group(); scene.add(book);
  const layers = Array.from({ length: N }, (_, k) => {
    const fromTop = N - 1 - k;
    const tex = fromTop === 0 ? top : fromTop === 1 ? second : ghosts[k % 3];
    const op = fromTop === 0 ? 1 : fromTop === 1 ? 0.75 : 0.32 + 0.3 * (k / N);
    const l = layerMesh(tex, op);
    l.mesh.renderOrder = k; book.add(l.group);
    return l;
  });
  const cover = coverMesh(); book.add(cover);
  // the front board peels away below; a faint ghost of the closed block stays where the book was
  const halo = glowSprite(C.lamp, 3.4, 0.16); halo.position.set(0, 0.25, 0); book.add(halo);

  const motes = dust(small ? 60 : 140, new THREE.Vector3(5, 3, 3), new THREE.Vector3(0, 0.9, 0)); scene.add(motes.points);

  // ── threads ──
  const threads = THREADS.map(([a, b, from, to], i) => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array((SEG + 1) * 3), along = new Float32Array(SEG + 1);
    for (let j = 0; j <= SEG; j++) along[j] = j / SEG;
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("along", new THREE.BufferAttribute(along, 1));
    const color = a[1] < 0 && b[1] > 0 ? C.cream : a[1] > 0 ? C.blue : C.lamp;
    const mat = new THREE.ShaderMaterial({
      vertexShader: threadVert, fragmentShader: threadFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: color.clone() }, uT: { value: 0 }, uOff: { value: i * 0.37 }, uHi: { value: 0 }, uAlpha: { value: 0 } },
    });
    const line = new THREE.Line(geo, mat); line.frustumCulled = false; line.renderOrder = 50; scene.add(line);
    const spark = glowSprite(color, 0.16, 0); spark.renderOrder = 60; scene.add(spark);
    const ends = [glowSprite(color, 0.12, 0), glowSprite(color, 0.12, 0)]; ends.forEach((e) => { e.renderOrder = 60; scene.add(e); });
    const lim = (n: number) => clamp(n, 0, N - 1);
    return { a: [lim(a[0]), a[1], a[2]] as End, b: [lim(b[0]), b[1], b[2]] as End, from, to, pos, geo, mat, spark, ends, hi: 0, apex: new THREE.Vector3(), samples: [] as THREE.Vector3[] };
  });

  // ── label ──
  const tag = document.createElement("div"); tag.className = "s-h3d-tag"; overlay.appendChild(tag);
  const hint = document.createElement("div"); hint.className = "s-h3d-hint"; hint.textContent = small ? "Drag to turn" : "Drag to turn · scroll to open"; overlay.appendChild(hint);
  let shown = -1;

  const orbit = makeOrbit(el, { yaw: -0.32, pitch: 0.62, yawRange: 0.9, pitchRange: 0.3 }, () => loop.kick());
  const target = new THREE.Vector3(0, 0.72, 0);
  const tmp = new THREE.Vector3(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), c0 = new THREE.Vector3(), c1 = new THREE.Vector3();
  const scr = { x: 0, y: 0, behind: false };

  const frame = (t: number, dt: number) => {
    orbit.update(t, dt);
    const s = orbit.s, dist = small ? 6.1 : 6.5;
    camera.position.set(Math.sin(s.yaw) * Math.cos(s.pitch), Math.sin(s.pitch), Math.cos(s.yaw) * Math.cos(s.pitch)).multiplyScalar(dist).add(target);
    camera.lookAt(target);

    // how far the book has come apart: the opening, a slow breath, and the page scroll
    const r = el.getBoundingClientRect();
    const scroll = clamp((window.innerHeight * 0.5 - (r.top + r.height * 0.5)) / (window.innerHeight * 0.7), 0, 1);
    const E = easeOut((t - 0.4) / 2.6) * (1 + 0.06 * Math.sin(t * 0.8)) + scroll * 0.55;
    const mid = (N - 1) / 2;
    book.position.y = 0.04 * Math.sin(t * 0.5);
    layers.forEach((l, k) => {
      l.group.position.y = 0.01 * k + k * 0.15 * E;
      l.group.rotation.z = (k - mid) * 0.012 * E;
      l.group.rotation.x = (k - mid) * 0.016 * E;
    });
    cover.position.y = -0.3 * E;
    book.updateMatrixWorld(true);

    // threads
    let hover = -1, best = 18;
    const fade = easeOut((t - 2.2) / 1.6);
    threads.forEach((th, i) => {
      const la = layers[N - 1 - th.a[0]].group, lb = layers[N - 1 - th.b[0]].group;
      p0.copy(spreadPoint(th.a[1], th.a[2])); la.localToWorld(p0);
      p1.copy(spreadPoint(th.b[1], th.b[2])); lb.localToWorld(p1);
      const h = 0.28 + p0.distanceTo(p1) * 0.32;
      c0.copy(p0).y += h; c1.copy(p1).y += h;
      th.apex.set(0, -9, 0); th.samples.length = 0;
      for (let j = 0; j <= SEG; j++) {
        const u = j / SEG, v = 1 - u;
        tmp.set(0, 0, 0).addScaledVector(p0, v * v * v).addScaledVector(c0, 3 * v * v * u).addScaledVector(c1, 3 * v * u * u).addScaledVector(p1, u * u * u);
        th.pos[j * 3] = tmp.x; th.pos[j * 3 + 1] = tmp.y; th.pos[j * 3 + 2] = tmp.z;
        if (tmp.y > th.apex.y) th.apex.copy(tmp);
        if (j % 4 === 0) th.samples.push(tmp.clone());
      }
      (th.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      th.ends[0].position.copy(p0); th.ends[1].position.copy(p1);
      const head = ((t * 0.26 + i * 0.37) % 1 + 1) % 1, hj = Math.round(head * SEG);
      th.spark.position.set(th.pos[hj * 3], th.pos[hj * 3 + 1], th.pos[hj * 3 + 2]);
      if (s.inside && fade > 0.5) {
        for (const q of th.samples) {
          st.project(q, scr);
          const d = Math.hypot(scr.x - s.px * st.size.w, scr.y - s.py * st.size.h);
          if (d < best) { best = d; hover = i; }
        }
      }
    });
    const active = hover >= 0 ? hover : fade > 0.9 ? Math.floor((t - 3.8) / 3.4) % threads.length : -1;
    threads.forEach((th, i) => {
      const k = 1 - Math.exp(-(dt || 1) * 5);
      th.hi += ((i === active ? 1 : 0) - th.hi) * k;
      th.mat.uniforms.uT.value = t; th.mat.uniforms.uHi.value = th.hi; th.mat.uniforms.uAlpha.value = fade;
      (th.spark.material as THREE.SpriteMaterial).opacity = fade * (0.55 + th.hi * 0.45);
      th.spark.scale.setScalar(0.14 + th.hi * 0.1);
      th.ends.forEach((e) => { (e.material as THREE.SpriteMaterial).opacity = fade * (0.35 + th.hi * 0.65); e.scale.setScalar(0.1 + th.hi * 0.12); });
    });
    if (active !== shown) {
      shown = active;
      if (active >= 0) {
        const th = threads[active];
        tag.innerHTML = `<b>${th.from}</b><i>→</i><b>${th.to}</b><span>Linked in the cross-reference library</span>`;
      }
      tag.classList.toggle("on", active >= 0);
    }
    if (active >= 0) {
      st.project(threads[active].apex, scr);
      tag.style.transform = `translate(${clamp(scr.x, 90, st.size.w - 90)}px, ${Math.max(64, scr.y - 14)}px) translate(-50%, -100%)`;
    }
    hint.classList.toggle("off", orbit.s.idle < 2 && !reduce);
    motes.update(t);
    st.renderer.render(scene, camera);
  };
  const loop = runLoop(el, reduce, 7.6, frame);
  st.onResize(() => loop.kick());
  const onScroll = () => loop.kick();
  window.addEventListener("scroll", onScroll, { passive: true });

  return {
    dispose() {
      loop.stop(); orbit.dispose(); window.removeEventListener("scroll", onScroll);
      tag.remove(); hint.remove(); st.dispose();
    },
  };
}

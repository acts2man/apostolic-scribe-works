import * as THREE from "three";
import {
  C, DISPLAY, JOHN_1, MountOpts, Mounted, SANS, SERIF, canvasTexture, clamp, coverMesh, dust, ease, easeOut, ghostLines,
  glowSprite, layerMesh, lineMat, makeOrbit, makeStage, paneWash, runLoop, spreadPoint, versePage, wrap,
} from "./shared";

/*
 * Concept 2 — The Scriptorium Lab. An open Bible on a platform inside a dark glass chamber. A scan of
 * light rises through it and each layer of the study lifts off and names itself: the KJV text, the
 * Greek, the cross-references, your notes, the message. John 1:1 throughout; the Greek, Strong's
 * numbers, the G3056 definition and the cross-references are the ones in the library (checked 2026-12-15).
 */

const TW = 1400, TH = 980;
const LAYERS: { n: string; title: string; sub: string; draw: (x: CanvasRenderingContext2D, w: number, h: number) => void }[] = [
  { n: "01", title: "The King James text", sub: "John 1, as it reads", draw: (x, w, h) => {
    paneWash(x, w, h, 0.08);
    versePage(x, 80, 90, 540, "THE GOSPEL ACCORDING TO ST. JOHN", "1", JOHN_1.slice(0, 3));
    versePage(x, 780, 90, 540, "JOHN 1", "", [...JOHN_1.slice(3), [14, "And the Word was made flesh, and dwelt among us, (and we beheld his glory, the glory as of the only begotten of the Father,) full of grace and truth."]]);
  } },
  { n: "02", title: "Greek and Hebrew", sub: "Every word to its Strong’s number", draw: (x, w, h) => {
    paneWash(x, w, h, 0.07);
    const rows: [string, string, string][][] = [
      [["Ἐν", "In", "G1722"], ["ἀρχῇ", "beginning", "G746"], ["ἦν", "was", "G2258"], ["ὁ", "the", "G3588"], ["λόγος", "Word", "G3056"]],
      [["καὶ", "and", "G2532"], ["ὁ", "the", "G3588"], ["λόγος", "Word", "G3056"], ["ἦν", "was", "G2258"], ["πρὸς", "with", "G4314"]],
      [["τὸν", "the", "G3588"], ["θεόν", "God", "G2316"], ["καὶ", "and", "G2532"], ["θεὸς", "God", "G2316"], ["ἦν", "was", "G2258"]],
    ];
    x.fillStyle = "rgba(201,170,113,.9)"; x.font = `600 22px ${SANS}`; x.letterSpacing = "6px"; x.fillText("JOHN 1:1 · WORD BY WORD", 80, 90); x.letterSpacing = "0px";
    rows.forEach((row, r) => row.forEach(([g, e, s], c) => {
      const cx = 80 + c * 112, cy = 190 + r * 230;
      x.fillStyle = "rgba(240,226,188,.96)"; x.font = `500 50px ${SERIF}`; x.fillText(g, cx, cy);
      x.fillStyle = "rgba(240,226,188,.6)"; x.font = `400 25px ${SERIF}`; x.fillText(e, cx, cy + 44);
      x.fillStyle = "rgba(150,175,214,.9)"; x.font = `700 17px ${SANS}`; x.fillText(s, cx, cy + 78);
    }));
    x.strokeStyle = "rgba(201,170,113,.5)"; x.lineWidth = 2; x.strokeRect(770, 80, 560, 600);
    x.fillStyle = "rgba(150,175,214,.95)"; x.font = `700 22px ${SANS}`; x.fillText("G3056", 810, 140);
    x.fillStyle = "rgba(240,226,188,.98)"; x.font = `500 96px ${SERIF}`; x.fillText("λόγος", 805, 250);
    x.fillStyle = "rgba(240,226,188,.6)"; x.font = `italic 400 30px ${SERIF}`; x.fillText("lógos", 810, 300);
    x.fillStyle = "rgba(240,226,188,.85)"; x.font = `400 30px ${SERIF}`;
    wrap(x, "something said (including the thought) … specially, (with the article in John) the Divine Expression (i.e. Christ).", 810, 370, 480, 42);
  } },
  { n: "03", title: "Cross-references", sub: "Where the rest of the Bible says it", draw: (x, w, h) => {
    paneWash(x, w, h, 0.06);
    const refs: [string, string][] = [
      ["Genesis 1:1", "In the beginning God created the heaven and the earth."],
      ["Colossians 1:17", "And he is before all things, and by him all things consist."],
      ["1 John 1:1", "That which was from the beginning, which we have heard, which we have seen with our eyes … of the Word of life;"],
      ["Matthew 1:23", "… they shall call his name Emmanuel, which being interpreted is, God with us."],
      ["John 20:28", "And Thomas answered and said unto him, My Lord and my God."],
      ["Revelation 19:13", "And he was clothed with a vesture dipped in blood: and his name is called The Word of God."],
    ];
    x.fillStyle = "rgba(201,170,113,.9)"; x.font = `600 22px ${SANS}`; x.letterSpacing = "6px"; x.fillText("JOHN 1:1 · LINKED PASSAGES", 80, 90); x.letterSpacing = "0px";
    refs.forEach(([r, t], i) => {
      const left = i < 3 ? 80 : 780; let y = 170 + (i % 3) * 270;
      x.fillStyle = "rgba(201,170,113,.95)"; x.beginPath(); x.arc(left + 8, y - 10, 7, 0, Math.PI * 2); x.fill();
      x.fillStyle = "rgba(230,207,156,.98)"; x.font = `600 40px ${DISPLAY}`; x.fillText(r, left + 32, y);
      x.fillStyle = "rgba(240,226,188,.72)"; x.font = `400 29px ${SERIF}`; y = wrap(x, t, left + 32, y + 48, 520, 39);
    });
  } },
  { n: "04", title: "Your study", sub: "Notes kept beside the verse", draw: (x, w, h) => {
    paneWash(x, w, h, 0.05);
    x.fillStyle = "rgba(201,170,113,.9)"; x.font = `600 22px ${SANS}`; x.letterSpacing = "6px"; x.fillText("MY STUDY · JOHN 1", 80, 90); x.letterSpacing = "0px";
    const notes = [
      "“In the beginning” opens John the way it opens Genesis.",
      "The Word was God: not a second, but God Himself, expressed.",
      "v. 14, the Word was made flesh. God was manifest in the flesh (1 Timothy 3:16).",
    ];
    let y = 180;
    notes.forEach((n) => {
      x.fillStyle = "rgba(201,170,113,.14)"; x.fillRect(70, y - 40, 580, 52);
      x.fillStyle = "rgba(240,226,188,.92)"; x.font = `italic 400 36px ${DISPLAY}`; y = wrap(x, n, 84, y, 560, 52) + 46;
    });
    x.fillStyle = "rgba(240,226,188,.25)";
    for (let i = 0; i < 14; i++) x.fillRect(780, 150 + i * 52, 480 - (i % 3) * 90, 3);
  } },
  { n: "05", title: "The message", sub: "An outline ready to preach", draw: (x, w, h) => {
    paneWash(x, w, h, 0.07);
    x.fillStyle = "rgba(201,170,113,.9)"; x.font = `600 22px ${SANS}`; x.letterSpacing = "6px"; x.fillText("MESSAGE OUTLINE", 80, 90); x.letterSpacing = "0px";
    x.fillStyle = "rgba(240,226,188,.98)"; x.font = `500 72px ${DISPLAY}`; x.fillText("The Word", 80, 200); x.fillText("Made Flesh", 80, 275);
    const pts: [string, string, string][] = [["I.", "The Word in the beginning", "John 1:1–3"], ["II.", "The light in the darkness", "John 1:4–5"], ["III.", "The Word made flesh", "John 1:14"]];
    pts.forEach(([n, t, r], i) => {
      const y = 380 + i * 150;
      x.fillStyle = "rgba(201,170,113,.95)"; x.font = `600 44px ${DISPLAY}`; x.fillText(n, 80, y);
      x.fillStyle = "rgba(240,226,188,.92)"; x.font = `400 36px ${SERIF}`; x.fillText(t, 170, y);
      x.fillStyle = "rgba(150,175,214,.85)"; x.font = `700 20px ${SANS}`; x.fillText(r.toUpperCase(), 172, y + 40);
    });
    x.fillStyle = "rgba(201,170,113,.9)"; x.font = `600 22px ${SANS}`; x.letterSpacing = "6px"; x.fillText("THE CLOSE", 780, 90); x.letterSpacing = "0px";
    x.fillStyle = "rgba(240,226,188,.9)"; x.font = `italic 400 40px ${DISPLAY}`;
    wrap(x, "“We beheld his glory, the glory as of the only begotten of the Father, full of grace and truth.”", 780, 190, 520, 56);
    x.fillStyle = "rgba(240,226,188,.22)";
    for (let i = 0; i < 7; i++) x.fillRect(780, 520 + i * 52, 500 - (i % 2) * 120, 3);
  } },
];

const CYCLE = 19;
const LIFT_AT = (i: number) => 0.8 + i * 1.9;
const LIFT_DUR = 2.1;
const HOLD_END = 15.4, DROP_DUR = 2.8;
const inOut = (x: number) => { x = clamp(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const HEIGHT = (i: number) => 0.5 + i * 0.4;

export function mount({ el, overlay, reduce, small }: MountOpts): Mounted {
  const st = makeStage(el, small, small ? 36 : 30);
  const { scene, camera } = st;
  const BOX = new THREE.Vector3(3.3, 2.75, 2.3), CEN = new THREE.Vector3(0, BOX.y / 2 - 0.12, 0);

  // ── chamber ──
  const chamber = new THREE.Group(); scene.add(chamber);
  const boxGeo = new THREE.BoxGeometry(BOX.x, BOX.y, BOX.z);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(boxGeo), lineMat(C.lamp, 0.28)); edges.position.copy(CEN); chamber.add(edges);
  const glassTex = canvasTexture(8, 256, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "rgba(150,175,214,0)"); g.addColorStop(0.7, "rgba(150,175,214,.5)"); g.addColorStop(1, "rgba(201,170,113,.9)");
    x.fillStyle = g; x.fillRect(0, 0, 8, 256);
  });
  const glass = new THREE.MeshBasicMaterial({ map: glassTex, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const panes: [number, number, number, number, number][] = [[0, 0, -BOX.z / 2, BOX.x, 0], [-BOX.x / 2, 0, 0, BOX.z, Math.PI / 2], [BOX.x / 2, 0, 0, BOX.z, -Math.PI / 2]];
  panes.forEach(([px, , pz, w, ry]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, BOX.y), glass); m.position.set(px, CEN.y, pz); m.rotation.y = ry; chamber.add(m); });
  const grid = new THREE.GridHelper(BOX.x, 22, C.lamp, C.lamp);
  (grid.material as THREE.Material).transparent = true; (grid.material as THREE.Material).opacity = 0.09; (grid.material as THREE.Material).depthWrite = false;
  grid.scale.z = BOX.z / BOX.x; grid.position.y = -0.12; chamber.add(grid);
  [1.25, 1.38].map((r, i) => {
    const pts = Array.from({ length: 129 }, (_, k) => new THREE.Vector3(Math.cos((k / 128) * Math.PI * 2) * r, -0.11, Math.sin((k / 128) * Math.PI * 2) * r * 0.82));
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat(C.lamp, i ? 0.18 : 0.4)); chamber.add(l); return l;
  });
  const floorGlow = glowSprite(C.lamp, 3.2, 0.22); floorGlow.position.set(0, 0.0, 0); chamber.add(floorGlow);

  // ── book ──
  const book = new THREE.Group(); scene.add(book);
  book.add(coverMesh());
  const block = canvasTexture(TW, TH, (x, w, h) => { paneWash(x, w, h, 0.05); ghostLines(x, w, h, 7, 0.26); });
  const base = layerMesh(block, 0.55); book.add(base.group);
  const layers = LAYERS.map((L, i) => {
    const l = layerMesh(canvasTexture(TW, TH, L.draw), 0.95);
    l.mesh.renderOrder = 10 + i; book.add(l.group);
    const lab = document.createElement("div"); lab.className = "s-h3d-lab";
    lab.innerHTML = `<em>${L.n}</em><b>${L.title}</b><span>${L.sub}</span>`; overlay.appendChild(lab);
    return { ...l, lab, y: 0, on: 0, lx: 0, ly: 0 };
  });

  // ── the scan ──
  const beamTex = canvasTexture(256, 64, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, "rgba(230,207,156,0)"); g.addColorStop(0.5, "rgba(230,207,156,1)"); g.addColorStop(1, "rgba(230,207,156,0)");
    x.fillStyle = g; x.fillRect(0, 0, 256, 64);
  });
  const beam = new THREE.Group(); scene.add(beam);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(BOX.x - 0.04, BOX.z - 0.04), new THREE.MeshBasicMaterial({ color: C.lamp, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  sheet.rotation.x = -Math.PI / 2; beam.add(sheet);
  const frame = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-BOX.x / 2, 0, -BOX.z / 2), new THREE.Vector3(BOX.x / 2, 0, -BOX.z / 2), new THREE.Vector3(BOX.x / 2, 0, BOX.z / 2), new THREE.Vector3(-BOX.x / 2, 0, BOX.z / 2),
  ]), lineMat(C.lamp2, 0.9)); beam.add(frame);
  [-1, 1].forEach((s) => {   // the bright edge on the glass where the scan meets it
    const m = new THREE.Mesh(new THREE.PlaneGeometry(BOX.z, 0.12), new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    m.position.x = s * BOX.x / 2; m.rotation.y = Math.PI / 2; beam.add(m);
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(BOX.x, 0.12), new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  back.position.z = -BOX.z / 2; beam.add(back);
  beam.position.copy(CEN).y = 0;

  const motes = dust(small ? 50 : 110, new THREE.Vector3(BOX.x * 0.9, BOX.y * 0.9, BOX.z * 0.9), CEN); scene.add(motes.points);

  // ── HUD ──
  const hud = document.createElement("div"); hud.className = "s-h3d-hud";
  hud.innerHTML = `<span>Specimen · John 1:1 · KJV</span><span class="r">Layer <b>00</b> / 05</span>`;
  overlay.appendChild(hud);
  const hudN = hud.querySelector("b")!;
  let lastN = -1, beamA = 0;

  const orbit = makeOrbit(el, { yaw: -0.42, pitch: 0.34, yawRange: 0.8, pitchRange: 0.22, sway: 0.16 }, () => loop.kick());
  const target = new THREE.Vector3(small ? 0.75 : 0, 1.08, 0);
  const tip = new THREE.Vector3(), scr = { x: 0, y: 0, behind: false };

  const draw = (t: number, dt: number) => {
    orbit.update(t, dt);
    const s = orbit.s, dist = small ? 8.6 : 8.1;
    camera.position.set(Math.sin(s.yaw) * Math.cos(s.pitch), Math.sin(s.pitch), Math.cos(s.yaw) * Math.cos(s.pitch)).multiplyScalar(dist).add(target);
    camera.lookAt(target);

    const c = reduce ? 13 : ((t % CYCLE) + CYCLE) % CYCLE;
    const drop = inOut((c - HOLD_END) / DROP_DUR);
    let scanY = 0.02, scanA = 0.35, risen = 0;
    layers.forEach((l, i) => {
      const up = inOut((c - LIFT_AT(i)) / LIFT_DUR);
      l.y = HEIGHT(i) * up * (1 - drop) + 0.012 * (i + 1);
      l.group.position.y = l.y + 0.015 * Math.sin(t * 0.9 + i);
      l.group.rotation.y = 0.04 * Math.sin(t * 0.3 + i) * up * (1 - drop);
      if (up > 0.02 && c < LIFT_AT(i) + 1.9) { scanY = l.y + 0.03; scanA = 1; }
      if (up > 0.95 && drop < 0.05) risen = i + 1;
      l.on += ((up > 0.9 && drop < 0.15 ? 1 : 0) - l.on) * (1 - Math.exp(-(dt || 1) * 2.4));
    });
    if (c > LIFT_AT(4) + 1.9 && c < HOLD_END) { const k = (c - (LIFT_AT(4) + 1.9)) / (HOLD_END - LIFT_AT(4) - 1.9); scanY = 0.05 + (HEIGHT(4) + 0.3) * (0.5 + 0.5 * Math.cos(k * Math.PI * 2)); scanA = 0.75; }
    if (c >= HOLD_END) { scanY = 0.02; scanA = 0.35 * drop; }
    if (c < LIFT_AT(0)) scanA = 0.35 * ease(c / 0.8);
    beam.position.y += (scanY - beam.position.y) * (1 - Math.exp(-(dt || 1) * 3.2));
    beamA += (scanA - beamA) * (1 - Math.exp(-(dt || 1) * 2.5));
    beam.children.forEach((m) => { const mat = (m as THREE.Mesh).material as THREE.MeshBasicMaterial; mat.opacity = (m === sheet ? 0.07 : m === frame ? 0.7 : 0.85) * beamA; });
    // a layer glows as the scan passes through it
    layers.forEach((l) => {
      const near = Math.exp(-Math.pow((beam.position.y - l.y) / 0.2, 2)) * beamA;
      (l.mesh.material as THREE.MeshBasicMaterial).opacity = 0.55 + 0.45 * Math.max(l.on, near);
      (l.edge.material as THREE.LineBasicMaterial).opacity = 0.35 + 0.65 * near;
    });
    book.updateMatrixWorld(true);

    layers.forEach((l, i) => {
      tip.copy(spreadPoint(1, -0.2)); l.group.localToWorld(tip);
      st.project(tip, scr);
      const x = clamp(scr.x + 16, 0, st.size.w - (small ? 140 : 200));
      const k = dt ? 1 - Math.exp(-dt * 8) : 1;
      l.lx += (x - l.lx) * k; l.ly += (scr.y - l.ly) * k;
      l.lab.style.transform = `translate(${l.lx}px, ${l.ly}px) translateY(-50%)`;
      l.lab.style.opacity = String(l.on);
    });
    if (risen !== lastN) { lastN = risen; hudN.textContent = String(risen).padStart(2, "0"); }
    motes.update(t);
    st.renderer.render(scene, camera);
  };
  const loop = runLoop(el, reduce, 13, draw);
  st.onResize(() => loop.kick());

  return { dispose() { loop.stop(); orbit.dispose(); layers.forEach((l) => l.lab.remove()); hud.remove(); st.dispose(); } };
}

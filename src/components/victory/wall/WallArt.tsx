import { useId } from "react";
import { GATES, OF, type GateKey, type GateState, type WallState } from "@/lib/victoryWall";

/* The drawings of the wall, ported from the approved design's `ring`, `gateSlots`,
   `wallSVG`, `gateRow` and `wallStack` — the same geometry, fed by the real wall. */

/** The watchtower ring: fifty-two ticks, one for every watch kept. */
export function Ring({ n, fresh = false, big = false }: { n: number; fresh?: boolean; big?: boolean }) {
  const shown = Math.min(n, OF);
  const ticks = Array.from({ length: OF }, (_, i) => {
    const a = ((-90 + (i * 360) / OF) * Math.PI) / 180;
    const cls = i < shown ? (fresh && i === shown - 1 ? "vic-tick vic-on vic-new" : "vic-tick vic-on") : "vic-tick";
    return <line key={i} className={cls} x1={(100 + 70 * Math.cos(a)).toFixed(1)} y1={(100 + 70 * Math.sin(a)).toFixed(1)} x2={(100 + 86 * Math.cos(a)).toFixed(1)} y2={(100 + 86 * Math.sin(a)).toFixed(1)} />;
  });
  return (
    <svg className="vic-ring" viewBox="0 0 200 200" role="img" aria-label={`${n} of ${OF} nights in the watchtower`}>
      {ticks}
      <text className="vic-num" x="100" y={big ? 110 : 120} textAnchor="middle" fontSize={big ? 58 : 72}>{n}</text>
      {big && <text className="vic-of" x="100" y="136" textAnchor="middle" fontSize="12">OF {OF}</text>}
    </svg>
  );
}

interface Slot { bx: number; y: number; mx: number; r: number }
function gateSlots(i: number, g: GateState) {
  const G = 352, BW = 25, BH = 25, ROWS = 7, x = [22, 186, 350, 514, 678][i], cx = x + 75;
  const slots: Slot[] = [];
  for (let r = 0; r < ROWS; r++) {
    const y = G - (r + 1) * BH, off = r % 2 ? -BW / 2 : 0;
    for (let c = 0; c <= 6; c++) {
      const bx = x + off + c * BW;
      if (bx >= x + 150 || bx + BW <= x) continue;
      const mx = Math.max(bx, x) + (Math.min(bx + BW, x + 150) - Math.max(bx, x)) / 2, my = y + BH / 2;
      if (Math.abs(mx - cx) < 27 && my > G - 74) continue;
      if (Math.abs(mx - cx) < 15 && my > G - 92) continue;
      slots.push({ bx, y, mx, r });
    }
  }
  const gone = new Set<number>();
  if (g.state === "breached") slots.forEach((s, k) => { if (s.r >= 5 && s.mx > x + 92) gone.add(k); });
  return { slots, gone, x, cx, G, BW, BH, ROWS };
}

const gateIndex = (k: GateKey) => GATES.findIndex((g) => g.key === k);

/** The wall as a picture — desktop. Each gate section is a button that focuses it. */
export function WallPicture({ wall, focus, fresh = {}, freshTower = false, onGate }: {
  wall: WallState; focus?: GateKey | null; fresh?: Partial<Record<GateKey, number>>; freshTower?: boolean; onGate?: (k: GateKey) => void;
}) {
  const uid = useId().replace(/:/g, "");
  const night = Math.min(wall.nights, OF);
  const TX = 852, G0 = 352, ttop = G0 - 260;
  const tower: JSX.Element[] = [];
  for (let r = 0; r < 13; r++) for (let c = 0; c < 4; c++) {
    const k = r * 4 + c, laid = k < night, isNew = freshTower && k === night - 1;
    tower.push(<rect key={`t${k}`} className={`${laid ? "vic-laid" : "vic-slot"}${isNew ? " vic-new" : ""}`} x={TX + c * 20 + 1} y={G0 - (r + 1) * 20 + 1} width="18" height="18" rx="1.5" />);
  }
  for (let m = 0; m < 3; m++) tower.push(<rect key={`m${m}`} className="vic-merlon" x={TX + 4 + m * 28} y={ttop - 14} width="16" height="13" rx="1" />);
  return (
    <svg className="vic-wall" viewBox="0 0 1000 420" role="img"
      aria-label={`The wall: ${wall.gates.map((g) => `${g.name} ${g.state}`).join(", ")}. Watchtower ${wall.nights} of ${OF}.`}>
      <defs>
        <radialGradient id={`${uid}halo`}><stop offset="0" style={{ stopColor: "var(--vic-gold-2)", stopOpacity: 0.32 }} /><stop offset="1" style={{ stopColor: "var(--vic-gold-2)", stopOpacity: 0 }} /></radialGradient>
        {wall.gates.map((g, i) => { const { x, G, ROWS, BH } = gateSlots(i, g); return <clipPath key={g.key} id={`${uid}cl${i}`}><rect x={x} y={G - ROWS * BH} width="150" height={ROWS * BH} /></clipPath>; })}
      </defs>
      <circle className="vic-halo" cx="892" cy="86" r="150" fill={`url(#${uid}halo)`} />
      <rect className="vic-ground" x="0" y="352" width="1000" height="1.5" />
      {wall.gates.map((g, i) => {
        const { slots, gone, x, cx, G, BW, BH, ROWS } = gateSlots(i, g);
        const top = G - ROWS * BH, nNew = fresh[g.key] || 0;
        const full = g.laid >= slots.length - gone.size;
        const sec = (
          <>
            {focus === g.key && <rect className="vic-focus" x={x - 8} y={top - 28} width="166" height={ROWS * BH + 74} rx="12" />}
            <rect className="vic-hit" x={x - 8} y={top - 28} width="166" height={ROWS * BH + 74} rx="12" />
            <g clipPath={`url(#${uid}cl${i})`}>
              {slots.map((s, k) => {
                if (gone.has(k)) return null;
                const laid = k < g.laid, isNew = laid && k >= g.laid - nNew;
                return <rect key={k} className={`${laid ? "vic-laid" : "vic-slot"}${isNew ? " vic-new" : ""}`} x={s.bx + 1} y={s.y + 1} width={BW - 2} height={BH - 2} rx="1.5" />;
              })}
            </g>
            {Array.from({ length: 6 }, (_, m) => <rect key={`mer${m}`} className={full ? "vic-laid" : "vic-merlon"} x={x + 4 + m * 25.2} y={top - 14} width="14" height="13" rx="1" />)}
            <path className="vic-arch" d={`M${cx - 24} ${G} V${G - 50} A24 24 0 0 1 ${cx + 24} ${G - 50} V${G} Z`} />
            {g.state === "breached" ? (
              <>
                <path className="vic-door-gone" d={`M${cx - 18} ${G} V${G - 48} A18 18 0 0 1 ${cx + 18} ${G - 48} V${G}`} />
                <path className="vic-rubble" d={`M${x + 96} ${G} l8 -10 l9 5 l8 -12 l10 9 l9 -4 l6 12 z`} />
                <path className="vic-crack" d={`M${x + 104} ${top + 50} l-7 18 l9 12 l-8 20`} />
              </>
            ) : (
              <>
                <path className="vic-door" d={`M${cx - 18} ${G} V${G - 48} A18 18 0 0 1 ${cx + 18} ${G - 48} V${G} Z`} />
                <path d={`M${cx} ${G - 66} V${G}`} stroke="var(--vic-laid-edge)" strokeWidth=".8" opacity=".6" />
              </>
            )}
            {g.state === "cracked" && <path className="vic-crack" d={`M${x + 58} ${top + 2} l-6 22 l10 14 l-7 26 l6 18`} />}
            <text className="vic-name" x={cx} y={G + 30} textAnchor="middle">{g.name}</text>
            <text className={`vic-cond${g.state === "standing" ? " vic-ok" : ""}`} x={cx} y={G + 47} textAnchor="middle">{g.state.toUpperCase()}</text>
          </>
        );
        return onGate ? (
          <g key={g.key} className="vic-sec" role="button" tabIndex={0} aria-label={`${g.name} gate, ${g.state}`}
            onClick={() => onGate(g.key)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onGate(g.key); } }}>{sec}</g>
        ) : <g key={g.key}>{sec}</g>;
      })}
      {tower}
      <circle className="vic-lamp" cx={TX + 40} cy={ttop - 30} r="5" />
      <text className="vic-name" x={TX + 40} y={G0 + 30} textAnchor="middle">Watchtower</text>
      <text className="vic-cond vic-ok" x={TX + 40} y={G0 + 47} textAnchor="middle">{wall.nights} OF {OF}</text>
    </svg>
  );
}

/** One gate as a row of its stones — the phone's version of the picture. */
export function GateRow({ g, fresh = {}, pressed, onGate }: { g: GateState; fresh?: Partial<Record<GateKey, number>>; pressed?: boolean; onGate?: (k: GateKey) => void }) {
  const { slots, gone } = gateSlots(gateIndex(g.key), g);
  const n = fresh[g.key] || 0;
  const cells = slots.map((_, k) => gone.has(k) ? <i key={k} className="vic-gone" /> : <i key={k} className={k < g.laid ? (k >= g.laid - n ? "vic-on vic-new" : "vic-on") : undefined} />);
  const inner = (
    <>
      <strong>{g.name}</strong><span className={`vic-state${g.state === "standing" ? " vic-on" : ""}`}>{g.state}</span>
      <span className="vic-bricks" aria-hidden="true">{cells}</span>
      <span className="vic-meta"><span>{g.laid} {g.laid === 1 ? "stone" : "stones"}</span><span>{g.state !== "standing" ? `repairing · ${g.repair} of 3` : g.ref}</span></span>
    </>
  );
  return onGate
    ? <button type="button" className="vic-grow" aria-pressed={!!pressed} onClick={() => onGate(g.key)}>{inner}</button>
    : <div className="vic-grow">{inner}</div>;
}

export function WallStack({ wall, focus, fresh = {}, freshTower = false, onGate }: {
  wall: WallState; focus?: GateKey | null; fresh?: Partial<Record<GateKey, number>>; freshTower?: boolean; onGate?: (k: GateKey) => void;
}) {
  return (
    <>
      <div className="vic-panel vic-tower-card">
        <Ring n={wall.nights} fresh={freshTower} big />
        <div>
          <p className="vic-label">Watchtower</p>
          <strong>{wall.nights} of {OF} nights kept</strong>
          <p>Every watch you keep lays a stone here. A missed night lays nothing and takes nothing.</p>
        </div>
      </div>
      <div className="vic-gstack">{wall.gates.map((g) => <GateRow key={g.key} g={g} fresh={fresh} pressed={focus === g.key} onGate={onGate} />)}</div>
    </>
  );
}

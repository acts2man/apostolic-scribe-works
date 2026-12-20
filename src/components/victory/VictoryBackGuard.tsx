import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Sheet } from "@/components/victory/wall/Sheet";
import { LEAVE_TO, VICTORY_START, victoryUp } from "@/lib/victoryNav";

/**
 * Keeps the phone's (and the browser's) own Back button inside Walk in Victory
 * (owner, 2026-12-20). Back steps through the section and up to Today; from
 * Today it asks "Leave Walk in Victory?". Yes, or Back pressed again, leaves.
 *
 * How: on entering Victory, the entry under the member's first Victory page is
 * turned into a "floor" (still a Victory address), and their page is put back on
 * top of it. Back can then never leave the section in one step: it lands on the
 * floor, and this puts a Victory page back on top (the one above where they were,
 * or Today with the question). Every Victory entry is marked, so coming back in
 * through the history does not lay a second floor.
 *
 * Mounted only while Victory is unlocked (in VictoryGate). The PIN screen is left
 * alone: there is nothing to lose there.
 */
type HistState = { idx?: number; vicFloor?: boolean; vicIn?: boolean; vicFloorIdx?: number } & Record<string, unknown>;

const state = (): HistState => (window.history.state ?? {}) as HistState;

export function VictoryBackGuard() {
  const loc = useLocation();
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const askingRef = useRef(false);
  const lastPath = useRef(loc.pathname);
  const leaving = useRef(false);
  const floorIdx = useRef<number | null>(null);

  // Lay the floor once, unless this entry already sits above one.
  useEffect(() => {
    const st = state();
    if (st.vicIn && typeof st.vicFloorIdx === "number") { floorIdx.current = st.vicFloorIdx; return; }
    if (st.vicFloor) return; // handled by the Back listener
    const idx = typeof st.idx === "number" ? st.idx : 0;
    const here = window.location.pathname + window.location.search + window.location.hash;
    window.history.replaceState({ ...st, vicFloor: true, vicFloorIdx: idx }, "", VICTORY_START);
    window.history.pushState({ ...st, idx: idx + 1, vicIn: true, vicFloorIdx: idx }, "", here);
    floorIdx.current = idx;
  }, []);

  // Mark every Victory page this visit adds, and remember where the member is.
  useEffect(() => {
    const st = state();
    // The floor is not a page they were on: the router can show it before the Back
    // listener runs, so it must not overwrite where they came from.
    if (!st.vicFloor) lastPath.current = loc.pathname;
    if (!st.vicFloor && !st.vicIn && floorIdx.current !== null) {
      window.history.replaceState({ ...st, vicIn: true, vicFloorIdx: floorIdx.current }, "");
    }
  }, [loc.key, loc.pathname]);

  const leave = useCallback(() => {
    leaving.current = true;
    askingRef.current = false;
    setAsking(false);
    const st = state();
    const below = floorIdx.current ?? 0;
    // Back past the floor to the page they came from; with nothing before it, Home.
    if (below > 0) window.history.go(st.vicFloor ? -1 : -2);
    else navigate(LEAVE_TO, { replace: true });
  }, [navigate]);

  // One listener for the whole visit: the router re-renders as it handles Back, and a
  // listener tied to that render would be swapped out before this event reached it.
  const navRef = useRef(navigate);
  const leaveRef = useRef(leave);
  navRef.current = navigate;
  leaveRef.current = leave;
  useEffect(() => {
    const onPop = () => {
      if (leaving.current || !state().vicFloor) return;
      if (askingRef.current) { leaveRef.current(); return; } // Back again while asking: leave
      const up = victoryUp(lastPath.current);
      // Let the router finish this Back first, then put a Victory page on top of the floor.
      window.setTimeout(() => {
        navRef.current(up ? up.to : VICTORY_START);
        if (!up) { askingRef.current = true; setAsking(true); }
      }, 0);
    };
    window.addEventListener("popstate", onPop, true);
    return () => window.removeEventListener("popstate", onPop, true);
  }, []);

  const stay = useCallback(() => { askingRef.current = false; setAsking(false); }, []);

  if (!asking) return null;
  return <LeaveVictory onStay={stay} onLeave={leave} />;
}

/** The question asked when Back is pressed on Today. */
export function LeaveVictory({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
  return (
    <Sheet label="Leave Walk in Victory?" eyebrow="Walk in Victory" title="Leave Walk in Victory?" onClose={onStay}>
      <div className="wv wv-sheet-body">
        <p className="wv-small" style={{ fontSize: 15, lineHeight: 1.5 }}>
          You are at the start of Walk in Victory. Leave it and go back to the rest of MinistryOS?
        </p>
        <div className="wv-sheet-foot">
          <button type="button" className="wv-btn" onClick={onStay} autoFocus>No, stay here</button>
          <button type="button" className="wv-btn ghost" onClick={onLeave}>Yes, leave</button>
        </div>
      </div>
    </Sheet>
  );
}

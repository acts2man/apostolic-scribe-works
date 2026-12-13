import { useEffect, useMemo, useState } from "react";
import { useVictoryWatches } from "@/hooks/useVictoryWatch";
import { buildWall, isNight, watchDay } from "@/lib/victoryWall";

/** The clock, refreshed every minute, so 6 pm turns the page to night without a reload. */
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

/** The user's watches and the wall they build, for the watch day we are in. */
export function useWall() {
  const now = useNow();
  const today = watchDay(now);
  const w = useVictoryWatches();
  const wall = useMemo(() => buildWall(w.watches, today), [w.watches, today]);
  const todayRow = useMemo(() => w.watches.find((x) => x.watch_date === today) ?? null, [w.watches, today]);
  return { ...w, now, today, wall, todayRow, night: isNight(now) };
}

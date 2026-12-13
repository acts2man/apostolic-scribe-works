import { useCallback, useEffect, useState } from "react";

function read(key: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(key);
    const list = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

/**
 * A set of ids kept in this browser's localStorage — nothing is sent to the
 * server, so what is saved here stays on this device. The screens that use it
 * say so in their wording.
 *
 * If the browser refuses storage (private mode, storage full) the set still
 * works for the visit and simply is not there next time.
 */
export function useDeviceSet(key: string) {
  const [ids, setIds] = useState<Set<string>>(() => read(key));

  // The key carries the signed-in user's id, which can arrive after first paint.
  useEffect(() => { setIds(read(key)); }, [key]);

  const toggle = useCallback((id: string): boolean => {
    const next = new Set(read(key));
    const on = !next.has(id);
    if (on) next.add(id); else next.delete(id);
    try { window.localStorage.setItem(key, JSON.stringify([...next])); } catch { /* kept for this visit only */ }
    setIds(next);
    return on;
  }, [key]);

  return { ids, toggle };
}

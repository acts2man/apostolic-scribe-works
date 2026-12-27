import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { LEAVE_TO, inVictory, victoryUp } from "@/lib/victoryNav";

interface NavHistoryEntry {
  path: string;
  label: string;
  timestamp: number;
}

// Map routes to human-readable labels
const ROUTE_LABELS: Record<string, string> = {
  "/": "Home",
  "/dashboard": "Home",
  "/bible": "Bible Reader",
  "/bible-reader": "Bible Reader",
  "/study": "Verse Reference",
  "/study-engine": "Study Engine",
  "/study-builder": "Study Builder",
  "/notes": "Notes & Workspace",
  "/message-builder": "Message Builder",
  "/sermons": "My Sermons",
  "/messages": "Messages",
  "/voice-profile": "Voice Profile",
  "/knowledge": "Knowledge Base",
  "/knowledge-base": "Knowledge Base",
  "/library": "Resource Library",
  "/topics": "Topics & Ideas",
  "/illustrations": "Illustrations",
  "/settings": "Settings",
  "/admin": "Admin",
  "/admin/audit": "System Audit",
  "/victory": "Walk in Victory",
  "/victory/wall": "My Wall",
  "/victory/progress": "Progress",
  "/victory/foundation": "Your knowledge base",
};

// Pages that should never display a back button (top-level destinations).
const ROOT_PATHS = new Set<string>([
  "/",
  "/dashboard",
  "/auth",
  "/onboarding",
]);

// Sign-in, checkout and onboarding are one-way doors: never offer "Back" into them.
const isEntryFlow = (path: string) => /^\/(auth|onboarding|checkout|reset-password)(\/|$)/.test(path);

function getLabel(path: string): string {
  if (ROUTE_LABELS[path]) return ROUTE_LABELS[path];
  // longest-prefix match wins
  let best: { label: string; len: number } | null = null;
  for (const [route, label] of Object.entries(ROUTE_LABELS)) {
    if (route === "/") continue;
    if (path.startsWith(route) && (!best || route.length > best.len)) {
      best = { label, len: route.length };
    }
  }
  return best?.label ?? "Back";
}

interface NavigationHistoryContextValue {
  canGoBack: boolean;
  previousLabel: string;
  goBack: () => void;
  /** True on Walk in Victory's start: "back" there leaves the section, and says so. */
  leavesVictory?: boolean;
}

const NavigationHistoryContext = createContext<NavigationHistoryContextValue>({
  canGoBack: false,
  previousLabel: "Back",
  goBack: () => {},
});

export function NavigationHistoryProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const historyRef = useRef<NavHistoryEntry[]>([]);
  const [canGoBack, setCanGoBack] = useState(false);
  const [previousLabel, setPreviousLabel] = useState("Back");
  const [leavesVictory, setLeavesVictory] = useState(false);

  useEffect(() => {
    const path = location.pathname;
    const current: NavHistoryEntry = {
      path,
      label: getLabel(path),
      timestamp: Date.now(),
    };

    const history = isEntryFlow(path) ? [] : historyRef.current.filter((e) => !isEntryFlow(e.path));
    historyRef.current = history;
    const last = history[history.length - 1];
    if (!isEntryFlow(path) && (!last || last.path !== current.path)) {
      historyRef.current = [...history, current].slice(-10);
    }

    // Inside Walk in Victory, Back goes up within the section (owner, 2026-12-20):
    // a gate to My Wall, any other page to Today, and from Today it says Leave.
    if (inVictory(path)) {
      const up = victoryUp(path);
      setCanGoBack(true);
      setPreviousLabel(up ? up.label : "Home");
      setLeavesVictory(!up);
      return;
    }
    setLeavesVictory(false);
    const prev = historyRef.current[historyRef.current.length - 2];
    // Suppress on root/landing destinations even if there's a prev entry.
    const isRoot = ROOT_PATHS.has(path);
    setCanGoBack(!!prev && !isRoot);
    setPreviousLabel(prev?.label ?? "Back");
  }, [location.pathname]);

  const goBack = useCallback(() => {
    const here = location.pathname;
    if (inVictory(here)) {
      const up = victoryUp(here);
      if (!up) { navigate(LEAVE_TO); return; }
      // Up inside the section: a real step back when the page before is the one above,
      // else the page is replaced. Either way the phone's own Back then agrees with this one.
      const h = historyRef.current;
      if (h[h.length - 2]?.path === up.to) { historyRef.current = h.slice(0, -1); navigate(-1); }
      else navigate(up.to, { replace: true });
      return;
    }
    const history = historyRef.current;
    if (history.length < 2) return;
    const prev = history[history.length - 2];
    historyRef.current = history.slice(0, -1);
    navigate(prev.path);
  }, [navigate, location.pathname]);

  return (
    <NavigationHistoryContext.Provider value={{ canGoBack, previousLabel, goBack, leavesVictory }}>
      {children}
    </NavigationHistoryContext.Provider>
  );
}

export function useNavigationHistory() {
  return useContext(NavigationHistoryContext);
}

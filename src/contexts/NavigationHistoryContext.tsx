import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";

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
  "/study": "Study Tools",
  "/study-engine": "Study Engine",
  "/study-tools": "Study Tools",
  "/notes": "Notes & Workspace",
  "/message-builder": "Message Builder",
  "/sermon-builder": "Message Builder",
  "/sermons": "My Sermons",
  "/messages": "Messages",
  "/voice-profile": "Voice Profile",
  "/knowledge": "Knowledge Base",
  "/knowledge-base": "Knowledge Base",
  "/library": "Apostolic Library",
  "/topics": "Topics & Ideas",
  "/illustrations": "Illustrations",
  "/settings": "Settings",
  "/admin": "Admin",
  "/admin/audit": "System Audit",
  "/journey": "Spiritual Journey",
  "/victory": "Victory Home",
  "/victory/walk": "My Walk",
  "/victory/battles": "My Battles",
  "/victory/foundation": "My Foundation",
  "/victory/resources": "My Resources",
  "/victory/checkin": "Daily Check-in",
  "/victory/scripture": "Scripture",
  "/victory/prayer": "Prayer Builder",
  "/victory/journal": "Journal",
  "/victory/profile": "Spiritual Profile",
};

// Pages that should never display a back button (top-level destinations).
const ROOT_PATHS = new Set<string>([
  "/",
  "/dashboard",
  "/auth",
  "/onboarding",
]);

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

  useEffect(() => {
    const path = location.pathname;
    const current: NavHistoryEntry = {
      path,
      label: getLabel(path),
      timestamp: Date.now(),
    };

    const history = historyRef.current;
    const last = history[history.length - 1];
    if (!last || last.path !== current.path) {
      historyRef.current = [...history, current].slice(-10);
    }

    const prev = historyRef.current[historyRef.current.length - 2];
    // Suppress on root/landing destinations even if there's a prev entry.
    const isRoot = ROOT_PATHS.has(path);
    setCanGoBack(!!prev && !isRoot);
    setPreviousLabel(prev?.label ?? "Back");
  }, [location.pathname]);

  const goBack = useCallback(() => {
    const history = historyRef.current;
    if (history.length < 2) return;
    const prev = history[history.length - 2];
    historyRef.current = history.slice(0, -1);
    navigate(prev.path);
  }, [navigate]);

  return (
    <NavigationHistoryContext.Provider value={{ canGoBack, previousLabel, goBack }}>
      {children}
    </NavigationHistoryContext.Provider>
  );
}

export function useNavigationHistory() {
  return useContext(NavigationHistoryContext);
}

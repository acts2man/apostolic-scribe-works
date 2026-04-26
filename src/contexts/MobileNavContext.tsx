import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";

export type NavLevel = 1 | 2 | 3;
export type SectionKey = "study" | "bible" | "message" | "victory" | null;

interface MobileNavState {
  currentLevel: NavLevel;
  parentSection: SectionKey;
  currentSection: SectionKey;
  // Direction of last transition for animation: forward (deeper) or back
  transitionDir: "forward" | "back";
  // Optional intent emitted to current page (e.g. "open-study-chat")
  intent: string | null;
}

interface MobileNavContextValue extends MobileNavState {
  enterSection: (section: Exclude<SectionKey, null>) => void;
  enterLevel3: (section: Exclude<SectionKey, null>) => void;
  goBack: () => void;
  goHome: () => void;
  emitIntent: (intent: string) => void;
  clearIntent: () => void;
  // Persistence for last-used Level 2 tab per section
  getLastTab: (section: Exclude<SectionKey, null>) => string | null;
  setLastTab: (section: Exclude<SectionKey, null>, tabId: string) => void;
}

const MobileNavContext = createContext<MobileNavContextValue | null>(null);

const STORAGE_KEYS: Record<Exclude<SectionKey, null>, string> = {
  study: "lastStudyTab",
  bible: "lastBibleTab",
  message: "lastMessageTab",
  victory: "lastVictoryTab",
};

export function MobileNavProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<MobileNavState>({
    currentLevel: 1,
    parentSection: null,
    currentSection: null,
    transitionDir: "forward",
    intent: null,
  });

  const enterSection = useCallback((section: Exclude<SectionKey, null>) => {
    setState((s) => ({
      ...s,
      currentLevel: 2,
      parentSection: section,
      currentSection: section,
      transitionDir: "forward",
    }));
  }, []);

  const enterLevel3 = useCallback((section: Exclude<SectionKey, null>) => {
    setState((s) => ({
      ...s,
      currentLevel: 3,
      parentSection: section,
      currentSection: section,
      transitionDir: "forward",
    }));
  }, []);

  const goBack = useCallback(() => {
    setState((s) => {
      if (s.currentLevel === 3) {
        return { ...s, currentLevel: 2, transitionDir: "back" };
      }
      if (s.currentLevel === 2) {
        return {
          ...s,
          currentLevel: 1,
          parentSection: null,
          currentSection: null,
          transitionDir: "back",
        };
      }
      return s;
    });
  }, []);

  const goHome = useCallback(() => {
    setState((s) => ({
      ...s,
      currentLevel: 1,
      parentSection: null,
      currentSection: null,
      transitionDir: "back",
    }));
  }, []);

  const emitIntent = useCallback((intent: string) => {
    setState((s) => ({ ...s, intent }));
  }, []);
  const clearIntent = useCallback(() => {
    setState((s) => ({ ...s, intent: null }));
  }, []);

  const getLastTab = useCallback((section: Exclude<SectionKey, null>) => {
    if (typeof window === "undefined") return null;
    return window.sessionStorage.getItem(STORAGE_KEYS[section]);
  }, []);
  const setLastTab = useCallback((section: Exclude<SectionKey, null>, tabId: string) => {
    if (typeof window === "undefined") return;
    window.sessionStorage.setItem(STORAGE_KEYS[section], tabId);
  }, []);

  // Auto-detect section based on route changes for deep links
  useEffect(() => {
    if (typeof window === "undefined") return;
    const path = window.location.pathname;
    if (path === "/" || path === "/dashboard" || path === "/journey") {
      setState((s) =>
        s.currentLevel === 1 ? s : { ...s, currentLevel: 1, parentSection: null, currentSection: null, transitionDir: "back" }
      );
    }
  }, []);

  return (
    <MobileNavContext.Provider
      value={{
        ...state,
        enterSection,
        enterLevel3,
        goBack,
        goHome,
        emitIntent,
        clearIntent,
        getLastTab,
        setLastTab,
      }}
    >
      {children}
    </MobileNavContext.Provider>
  );
}

export function useMobileNav() {
  const ctx = useContext(MobileNavContext);
  if (!ctx) {
    // Safe fallback for components that mount outside the provider
    return {
      currentLevel: 1 as NavLevel,
      parentSection: null as SectionKey,
      currentSection: null as SectionKey,
      transitionDir: "forward" as const,
      intent: null as string | null,
      enterSection: () => {},
      enterLevel3: () => {},
      goBack: () => {},
      goHome: () => {},
      emitIntent: () => {},
      clearIntent: () => {},
      getLastTab: () => null,
      setLastTab: () => {},
    } satisfies MobileNavContextValue;
  }
  return ctx;
}

import { createContext, useContext, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Flame, MessageCircle, PanelRightClose, X } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import CompanionChat from "@/components/victory/CompanionChat";

// Persistent right-hand Companion ("Michael") dock for the whole Victory section.
// Same approach as the Bible Reader study-chat dock (welded there, so rebuilt
// cleanly here): a persistent right aside on desktop with a collapse toggle, and
// a slide-in sheet on mobile. Lives INSIDE VictoryGate (it's the gate's Outlet
// child), and the collapse state is persisted in localStorage — matching how the
// Bible Reader persists its UI toggles.

const OPEN_KEY = "victory_companion_open";

const SECTION_LABELS: Record<string, string> = {
  "/victory/getting-started": "Getting Started",
  "/victory": "Victory Home",
  "/victory/foundation": "My Foundation",
  "/victory/walk": "My Walk",
};

function sectionLabel(pathname: string): string {
  if (SECTION_LABELS[pathname]) return SECTION_LABELS[pathname];
  const hit = Object.keys(SECTION_LABELS).find(
    (p) => p !== "/victory" && pathname.startsWith(p),
  );
  return hit ? SECTION_LABELS[hit] : "Victory";
}

interface CompanionCtx {
  isMobile: boolean;
  desktopOpen: boolean;
  setDesktopOpen: (v: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
  section: string;
}

const Ctx = createContext<CompanionCtx | null>(null);

export function useVictoryCompanion(): CompanionCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useVictoryCompanion must be used within VictoryCompanionLayout");
  return c;
}

// ── Layout (route element under VictoryGate) ─────────────────────────────────
export default function VictoryCompanionLayout() {
  const isMobile = useIsMobile();
  const location = useLocation();
  const section = sectionLabel(location.pathname);
  // Home places the dock itself (full-width hero on top, content + Michael below).
  const isHome = location.pathname === "/victory";

  const [desktopOpen, setDesktopOpenState] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return window.localStorage.getItem(OPEN_KEY) !== "0";
  });
  const setDesktopOpen = (v: boolean) => {
    setDesktopOpenState(v);
    try {
      window.localStorage.setItem(OPEN_KEY, v ? "1" : "0");
    } catch {
      /* ignore */
    }
  };

  // Off Home, Michael starts closed: he opens over the page when you ask for
  // him, and never covers content you did not ask him to cover.
  const [overlayOpen, setOverlayOpen] = useState(false);
  useEffect(() => {
    setOverlayOpen(false);
  }, [location.pathname]);

  const [mobileOpen, setMobileOpen] = useState(false);
  // Close the mobile sheet whenever the section changes.
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const value: CompanionCtx = {
    isMobile,
    desktopOpen,
    setDesktopOpen,
    mobileOpen,
    setMobileOpen,
    section,
  };

  return (
    <Ctx.Provider value={value}>
      {isHome || isMobile ? (
        // Home composes its own hero + split; mobile is always full-width.
        <Outlet />
      ) : (
        // Everywhere else Michael floats over the page instead of taking a
        // column out of it — the 320px dock squeezed the content at laptop
        // widths and made every screen reflow around him.
        <>
          <Outlet />
          {overlayOpen && (
            <div className="hidden md:block fixed right-5 bottom-5 z-40 w-[380px]">
              <CompanionDesktopDock overlay onClose={() => setOverlayOpen(false)} />
            </div>
          )}
        </>
      )}

      {/* Desktop: collapsed rail to bring Michael back */}
      {!isMobile && (isHome ? !desktopOpen : !overlayOpen) && (
        <button
          type="button"
          onClick={() => (isHome ? setDesktopOpen(true) : setOverlayOpen(true))}
          title="Open Michael"
          aria-label="Open Michael, your companion"
          className="hidden md:flex fixed right-6 bottom-6 z-40 h-14 w-14 items-center justify-center rounded-full bg-[#232830] text-[#e9dfc6] shadow-[0_18px_40px_-14px_#10131b66] hover:bg-[#2c323c] transition-colors"
        >
          <MessageCircle className="h-5 w-5" />
        </button>
      )}

      {/* Mobile: floating button + slide-in sheet */}
      {isMobile && <CompanionMobile />}
    </Ctx.Provider>
  );
}

// ── Desktop dock (reused by the layout and by Victory Home) ───────────────────
export function CompanionDesktopDock({
  overlay = false,
  onClose,
}: {
  overlay?: boolean;
  onClose?: () => void;
}) {
  const { setDesktopOpen, section } = useVictoryCompanion();
  return (
    <aside
      className={cn(
        "mos-companion-light hidden md:flex",
        overlay ? "w-full" : "sticky top-6 self-start",
      )}
    >
      <div className="flex items-center justify-between pb-2.5">
        <span className="mos-eyebrow">Michael</span>
        <button
          type="button"
          onClick={() => (onClose ? onClose() : setDesktopOpen(false))}
          title={overlay ? "Close Michael" : "Collapse Michael"}
          className="p-1 text-[#b4b8bd] hover:text-[#5f666f] transition-colors"
          aria-label={overlay ? "Close companion" : "Collapse companion"}
        >
          {overlay ? <X className="h-4 w-4" /> : <PanelRightClose className="h-4 w-4" />}
        </button>
      </div>
      <CompanionChat section={section} compact />
    </aside>
  );
}

// ── Mobile (FAB + bottom sheet) ───────────────────────────────────────────────
function CompanionMobile() {
  const { mobileOpen, setMobileOpen, section } = useVictoryCompanion();
  return (
    <>
      {!mobileOpen && (
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open Michael, your companion"
          className="md:hidden fixed right-4 z-40 h-14 w-14 rounded-full bg-accent text-charcoal-black shadow-xl flex items-center justify-center active:scale-95 transition-transform"
          style={{ bottom: "calc(80px + env(safe-area-inset-bottom))" }}
        >
          <Flame className="h-6 w-6" />
        </button>
      )}

      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/60 animate-in fade-in"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="absolute inset-x-0 bottom-0 h-[80vh] bg-charcoal-black rounded-t-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-300"
            onClick={(e) => e.stopPropagation()}
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          >
            <div className="flex items-center justify-between px-4 pt-3 pb-2 shrink-0">
              <span className="text-[11px] uppercase tracking-[0.2em] text-warm-white/50">
                Michael · {section}
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="text-warm-white/60 hover:text-warm-white p-1"
                aria-label="Close companion"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden px-3 pb-3">
              <CompanionChat section={section} compact />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

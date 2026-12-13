import { createContext, useContext, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Flame } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import CompanionChat from "@/components/victory/CompanionChat";
import "@/styles/app/victory.css";

// Persistent right-hand Companion ("Michael") dock for the whole Victory section.
// Same approach as the Bible Reader study-chat dock (welded there, so rebuilt
// cleanly here): a persistent right aside on desktop with a collapse toggle, and
// a slide-in sheet on mobile. Lives INSIDE VictoryGate (it's the gate's Outlet
// child), and the collapse state is persisted in localStorage — matching how the
// Bible Reader persists its UI toggles.

const OPEN_KEY = "victory_companion_open";

const SECTION_LABELS: Record<string, string> = {
  "/victory/getting-started": "Getting Started",
  "/victory": "Today",
  "/victory/wall": "The Wall",
  "/victory/armory": "The Armory",
  "/victory/ride": "The Night Ride",
  "/victory/foundation": "My Foundation",
  "/victory/assembly": "The Assembly",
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
  // The old Victory Home placed the dock itself beside its content. Today (the
  // Wall redesign) does not: Michael opens over every screen the same way, as the
  // design's "Michael" button does.
  const isHome = false;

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

  // Handing something to Michael from elsewhere on the page has to open him
  // first, or the text lands in a panel nobody can see.
  useEffect(() => {
    const open = () => {
      if (isMobile) setMobileOpen(true);
      else if (isHome) setDesktopOpenState(true);
      else setOverlayOpen(true);
    };
    window.addEventListener("victory:ask-michael", open);
    return () => window.removeEventListener("victory:ask-michael", open);
  }, [isMobile, isHome]);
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
          className="mos-wall-fab hidden md:flex"
        >
          <span className="mos-wall-fab-av"><Flame /></span>
          <span className="mos-wall-fab-t">Michael</span>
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
      <CompanionChat
        section={section}
        compact
        title="Michael"
        onClose={() => (onClose ? onClose() : setDesktopOpen(false))}
      />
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
          className="mos-wall-fab mos-wall-fab-m md:hidden"
          style={{ bottom: "calc(80px + env(safe-area-inset-bottom))" }}
        >
          <span className="mos-wall-fab-av"><Flame /></span>
        </button>
      )}

      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-[#10131b]/45 animate-in fade-in"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="mos-companion-light mos-companion-sheet absolute inset-x-0 bottom-0 h-[86vh] animate-in slide-in-from-bottom duration-300"
            onClick={(e) => e.stopPropagation()}
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          >
            {/* Grab handle — the sheet reads as something you can pull down. */}
            <span className="mos-companion-grip" aria-hidden />
            <CompanionChat
              section={section}
              compact
              title={`Michael · ${section}`}
              onClose={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}
    </>
  );
}

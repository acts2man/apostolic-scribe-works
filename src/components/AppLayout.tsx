import { Outlet, useLocation, matchPath, Link } from "react-router-dom";
import { SidebarProvider, useSidebar } from "@/components/ui/sidebar";
import { AppSidebar, initialsOf } from "./AppSidebar";
import MobileBottomNav from "./MobileBottomNav";
import PlanGuard from "./PlanGuard";
import SectionTour from "./tour/SectionTour";
import { CreditPill } from "./credits/CreditPill";
import CreditWatcher from "./credits/CreditWatcher";
import { ViewAsBanner } from "./viewas/ViewAs";
import { MobileNavProvider } from "@/contexts/MobileNavContext";
import { useProfile } from "@/hooks/useProfile";
import { useAuth } from "@/contexts/AuthContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { Suspense, useEffect, type CSSProperties } from "react";
import { Flame } from "lucide-react";
import { noteRoute } from "@/lib/supportContext";
import { attachStoredReferral } from "@/lib/referral";
import { warmPages } from "@/lib/lazyPage";
import PageLoading from "./PageLoading";
import "@/styles/app/shell.css";

function MobileRouteSync() {
  const { isMobile, setOpenMobile } = useSidebar(); const location = useLocation();
  useEffect(() => { if (isMobile) setOpenMobile(false); }, [location.pathname, location.search, isMobile, setOpenMobile]);
  // A help request filed from /help still records the screen the member came from.
  useEffect(() => { noteRoute(location.pathname); }, [location.pathname]);
  return null;
}

/** Phone: inside these sections the brand bar steps aside for the page. */
const SECTION_PATHS = [
  "/bible", "/bible-reader", "/study", "/study-engine", "/study-builder", "/notes",
  "/sermons", "/message-builder", "/messages", "/sermon-builder", "/knowledge", "/voice-profile",
  "/library", "/topics", "/illustrations",
  "/victory",
];

/**
 * The frame around every signed-in screen.
 *
 * Tablet and wider: the dark rail on the left, and the page fills the rest. There
 * is no bar across the top — each page carries its own heading.
 * Phone: a light top bar with the brand and your account, the page, and the dock.
 */
function LayoutShell() {
  const { user, isViewingAs } = useAuth(); const { profile } = useProfile();
  // Arrived through a referral link before signing up: tie this account to the referrer, once.
  useEffect(() => { if (user && !isViewingAs) void attachStoredReferral(); }, [user?.id, isViewingAs]); // eslint-disable-line react-hooks/exhaustive-deps
  // Once signed in, fetch the everyday pages' files in the background (see warmPages).
  useEffect(() => { if (user) warmPages(); }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const isMobile = useIsMobile(); const location = useLocation();
  const isViewportLocked = !isMobile && ["/bible", "/bible-reader", "/study", "/study-engine"].some((p) => matchPath({ path: p, end: false }, location.pathname)) && !location.pathname.endsWith("/getting-started");
  const displayName = profile?.display_name || user?.user_metadata?.display_name || "Minister";
  // On a phone the brand bar is drawn on Home and the account pages only. Inside a
  // section (Reader, Study, the builder, Walk in Victory...) the page takes the whole
  // screen (owner, 2026-12-20); the dock's Back returns to Home, which has the bar.
  // --mx-top is the height sticky things clear; with no bar it is 0.
  const noTop = isMobile && SECTION_PATHS.some((p) => matchPath({ path: p, end: false }, location.pathname));
  return (
    <div className={`ministry-app h-dvh md:overflow-hidden flex w-full${noTop ? " mos-notop" : ""}`} style={noTop ? ({ "--mx-top": "0px" } as CSSProperties) : undefined}>
      <MobileRouteSync /><AppSidebar />
      <div className="flex-1 flex flex-col min-w-0 md:h-dvh md:overflow-hidden">
        {!noTop && <header className="mos-mtop md:hidden">
          <Link to="/dashboard" className="mos-mtop-brand" aria-label="MinistryOS overview"><span className="mos-rail-glyph"><Flame /></span><b>MinistryOS</b></Link>
          <CreditPill variant="bar" />
          <Link to="/account" className="mos-mtop-avatar" aria-label="Your account">{profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : initialsOf(displayName)}</Link>
        </header>}
        <main id="main-content" data-workspace={location.pathname.split("/")[1]}
          className={`mos-app-main ${location.pathname.startsWith("/victory") ? "mos-victory-surface" : ""} ${isViewportLocked ? "is-locked flex-1 min-h-0 overflow-hidden" : "flex-1 overflow-auto md:min-h-0"}`}
          style={isMobile ? { paddingBottom: "calc(90px + env(safe-area-inset-bottom))" } : undefined}>
          <Suspense fallback={<PageLoading />}><PlanGuard><Outlet /></PlanGuard></Suspense>
        </main>
      </div>
      <MobileBottomNav />
      {/* No first-visit tours while an admin views as a member: they would save as seen for them. */}
      {!isViewingAs && <SectionTour />}
      <CreditWatcher />
      <ViewAsBanner />
    </div>
  );
}

export default function AppLayout() {
  const isMobile = useIsMobile();
  return <MobileNavProvider><SidebarProvider defaultOpen={!isMobile} style={{ "--sidebar-width": "252px", "--sidebar-width-icon": "64px" } as CSSProperties}><LayoutShell /></SidebarProvider></MobileNavProvider>;
}

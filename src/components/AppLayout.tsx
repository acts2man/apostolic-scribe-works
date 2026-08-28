import { Outlet, useLocation, matchPath } from "react-router-dom";
import { SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import MobileBottomNav from "./MobileBottomNav";
import { MobileNavProvider } from "@/contexts/MobileNavContext";
import { useSubscription } from "@/hooks/useSubscription";
import { useProfile } from "@/hooks/useProfile";
import { useAuth } from "@/contexts/AuthContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { useState, useEffect } from "react";
import { Calendar, ChevronLeft, Clock } from "lucide-react";
import { format } from "date-fns";
import flameLogo from "@/assets/flame-logo.webp";
import { useNavigationHistory } from "@/contexts/NavigationHistoryContext";

function LiveClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="flex items-center gap-1.5 text-accent text-xs font-medium">
      <Clock className="h-3.5 w-3.5" />
      {format(now, "h:mm:ss a")}
    </span>
  );
}

/** Auto-close mobile sidebar drawer when the route changes */
function MobileRouteSync() {
  const { isMobile, setOpenMobile } = useSidebar();
  const location = useLocation();
  useEffect(() => {
    if (isMobile) setOpenMobile(false);
  }, [location.pathname, location.search, isMobile, setOpenMobile]);
  return null;
}

function LayoutShell() {
  const { plan } = useSubscription();
  const { user } = useAuth();
  const { profile } = useProfile();
  const isMobile = useIsMobile();
  const { canGoBack, previousLabel, goBack } = useNavigationHistory();
  const location = useLocation();

  // Pages that manage their own viewport-locked, internal-scroll layout on desktop.
  // For these, <main> must NOT scroll and must NOT add padding (desktop only).
  const VIEWPORT_LOCKED_PATHS = ["/bible", "/bible-reader", "/study", "/study-engine"];
  const isViewportLocked = !isMobile && VIEWPORT_LOCKED_PATHS.some((p) =>
    matchPath({ path: p, end: false }, location.pathname),
  );

  const displayName = profile?.display_name || user?.user_metadata?.display_name || "Minister";
  const avatarUrl = profile?.avatar_url;
  const planLabel = plan === "minister_plus" ? "Minister+" : plan === "pro" ? "Pro" : "Free";

  return (
    <div className="h-screen md:overflow-hidden flex w-full">
      <MobileRouteSync />
      <AppSidebar />
      <div className="flex-1 flex flex-col min-w-0 md:h-screen md:overflow-hidden">
        {/* Header — mobile (compact) */}
        <header className="md:hidden h-[52px] flex items-center justify-between border-b border-accent/10 px-4 bg-charcoal-black sticky top-0 z-30">
          <div className="flex items-center gap-2.5 min-w-0">
            <SidebarTrigger className="text-warm-white/70 hover:text-accent" />
            {canGoBack ? (
              <button
                type="button"
                onClick={goBack}
                aria-label={`Back to ${previousLabel}`}
                className="inline-flex items-center gap-1 h-9 px-2 rounded-full text-warm-white/90 hover:text-accent hover:bg-warm-white/5 transition-colors min-w-0"
              >
                <ChevronLeft className="h-4 w-4 shrink-0" />
                <span className="text-sm font-medium truncate max-w-[140px]">{previousLabel}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <img src={flameLogo} alt="MinistryOS" className="h-6 w-6 object-contain" />
                <span className="text-sm font-semibold text-warm-white">MinistryOS</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                plan === "free"
                  ? "bg-warm-white/10 text-warm-white/60 border-warm-white/20"
                  : "bg-accent/20 text-accent border-accent/30"
              }`}
            >
              {planLabel}
            </span>
            <div className="h-8 w-8 rounded-full overflow-hidden luxury-gradient flex items-center justify-center border border-accent/30 shrink-0">
              {avatarUrl ? (
                <img src={avatarUrl} alt={displayName} className="h-full w-full object-cover" />
              ) : (
                <span className="text-charcoal-black font-bold text-xs">
                  {displayName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
          </div>
        </header>

        {/* Header — desktop (full) */}
        <header className="hidden md:flex h-16 items-center justify-between border-b border-accent/10 px-6 lg:px-10 bg-charcoal-black sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <SidebarTrigger className="text-warm-white/70 hover:text-accent" />
            {canGoBack && (
              <button
                type="button"
                onClick={goBack}
                aria-label={`Back to ${previousLabel}`}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-accent/20 bg-warm-white/5 hover:bg-accent/15 text-warm-white/85 hover:text-accent transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="text-sm font-medium truncate max-w-[180px]">{previousLabel}</span>
              </button>
            )}
            <div className="hidden md:flex items-center gap-3">
              <div className="h-11 w-11 rounded-full overflow-hidden luxury-gradient flex items-center justify-center shadow-md border-2 border-accent/30 shrink-0">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={displayName} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-charcoal-black font-bold text-sm">
                    {displayName.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div>
                <p className="text-sm font-semibold text-warm-white leading-tight flex items-center gap-1.5">
                  <span className="text-accent">✦</span> Welcome back, {displayName}
                </p>
                <p className="text-[11px] text-warm-white/40">
                  Overview of your ministry workspace
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden lg:flex items-center gap-1.5 text-xs font-medium text-accent border border-accent/20 rounded-full px-3.5 py-1.5 bg-accent/10">
              <Calendar className="h-3.5 w-3.5" />
              {format(new Date(), "EEEE, MMMM d, yyyy")}
            </span>
            <div className="hidden lg:block">
              <LiveClock />
            </div>
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                plan === "free"
                  ? "bg-warm-white/10 text-warm-white/60 border-warm-white/20"
                  : "bg-accent/20 text-accent border-accent/30"
              }`}
            >
              {planLabel}
            </span>
          </div>
        </header>

        <main
          className={
            isViewportLocked
              ? // Desktop, viewport-locked pages: no padding, no scroll, page handles its own panels
                "flex-1 min-h-0 overflow-hidden bg-warm-white"
              : // Default: scrollable content area (mobile keeps existing behavior)
                "flex-1 overflow-auto px-4 py-6 md:px-6 md:py-8 lg:px-10 lg:py-10 bg-warm-white md:min-h-0"
          }
          style={isMobile ? { paddingBottom: "calc(80px + env(safe-area-inset-bottom))" } : undefined}
        >
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <MobileBottomNav />
    </div>
  );
}

export default function AppLayout() {
  const isMobile = useIsMobile();
  // Sidebar starts collapsed on mobile, expanded on desktop
  return (
    <MobileNavProvider>
      <SidebarProvider defaultOpen={!isMobile}>
        <LayoutShell />
      </SidebarProvider>
    </MobileNavProvider>
  );
}

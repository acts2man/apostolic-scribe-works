import { Outlet } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { useSubscription } from "@/hooks/useSubscription";
import { useProfile } from "@/hooks/useProfile";
import { useAuth } from "@/contexts/AuthContext";
import { useState, useEffect } from "react";
import { Calendar, Clock } from "lucide-react";
import { format } from "date-fns";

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

export default function AppLayout() {
  const { plan } = useSubscription();
  const { user } = useAuth();
  const { profile } = useProfile();

  const displayName = profile?.display_name || user?.user_metadata?.display_name || "Minister";
  const avatarUrl = profile?.avatar_url;
  const planLabel = plan === "minister_plus" ? "Minister+" : plan === "pro" ? "Pro" : "Free";

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          {/* Premium header bar — solid black */}
          <header className="h-16 flex items-center justify-between border-b border-accent/10 px-6 lg:px-10 bg-charcoal-black sticky top-0 z-30">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-warm-white/70 hover:text-accent" />
              <div className="hidden md:flex items-center gap-3">
                {/* Avatar */}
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
              {/* Date */}
              <span className="hidden lg:flex items-center gap-1.5 text-xs font-medium text-accent border border-accent/20 rounded-full px-3.5 py-1.5 bg-accent/10">
                <Calendar className="h-3.5 w-3.5" />
                {format(new Date(), "EEEE, MMMM d, yyyy")}
              </span>
              {/* Live clock */}
              <div className="hidden lg:block">
                <LiveClock />
              </div>
              {/* Plan badge */}
              <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${plan === "free" ? "bg-warm-white/10 text-warm-white/60 border-warm-white/20" : "bg-accent/20 text-accent border-accent/30"}`}>
                {planLabel}
              </span>
            </div>
          </header>

          <main className="flex-1 overflow-auto px-6 py-8 lg:px-10 lg:py-10 bg-warm-white">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

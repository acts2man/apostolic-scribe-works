import { Outlet, useLocation, matchPath, Link } from "react-router-dom";
import { SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import MobileBottomNav from "./MobileBottomNav";
import { MobileNavProvider } from "@/contexts/MobileNavContext";
import { useSubscription } from "@/hooks/useSubscription";
import { useProfile } from "@/hooks/useProfile";
import { useAuth } from "@/contexts/AuthContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { useState, useEffect, type CSSProperties } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { useNavigationHistory } from "@/contexts/NavigationHistoryContext";

const routeNames: Record<string, [string, string]> = {
  "/dashboard":["Workspace","Overview"], "/journey":["Your walk","Journey map"],
  "/bible":["Study","Bible Reader"], "/study":["Study","Study Tools"], "/study-engine":["Study","Study Engine"],
  "/sermons":["Preach","Message Builder"], "/message-builder":["Preach","Message Builder"],
  "/sermons/getting-started":["Preach","Getting started"], "/voice-profile":["Preach","Voice Profile"],
  "/knowledge":["Your collection","Knowledge Base"], "/notes":["Your collection","Notes & Workspace"],
  "/library":["Your collection","Resource Library"], "/topics":["Your collection","Topics & Ideas"], "/illustrations":["Your collection","Illustrations"],
  "/victory":["Walk in victory","Home"], "/victory/walk":["Walk in victory","My Walk"], "/victory/battles":["Walk in victory","My Battles"],
  "/victory/foundation":["Walk in victory","My Foundation"], "/victory/resources":["Walk in victory","My Resources"], "/victory/checkin":["Walk in victory","Check in"],
  "/victory/getting-started":["Walk in victory","Getting started"], "/settings":["Workspace","Settings"], "/account":["Workspace","My Account"],
};
function LiveClock() {
  const [now,setNow] = useState(new Date());
  useEffect(()=>{const t=setInterval(()=>setNow(new Date()),1000);return()=>clearInterval(t);},[]);
  return <span className="hidden xl:block text-[12px] text-[#818a97] tabular-nums">{format(now,"MMM d, yyyy")} <span className="px-2 text-white/15">/</span> {format(now,"h:mm:ss a")}</span>;
}
function MobileRouteSync() {
  const {isMobile,setOpenMobile}=useSidebar(); const location=useLocation();
  useEffect(()=>{if(isMobile)setOpenMobile(false);},[location.pathname,location.search,isMobile,setOpenMobile]);
  return null;
}
function LayoutShell() {
  const {plan,isLoading:planLoading}=useSubscription(); const {user}=useAuth(); const {profile}=useProfile();
  const isMobile=useIsMobile(); const {canGoBack,previousLabel,goBack}=useNavigationHistory(); const location=useLocation();
  const isViewportLocked=!isMobile && ["/bible","/bible-reader","/study","/study-engine"].some(p=>matchPath({path:p,end:false},location.pathname));
  const displayName=profile?.display_name || user?.user_metadata?.display_name || "Minister";
  // Render nothing rather than a guess while the plan is unknown. This used to
  // default to "Free", so every page load flashed "Free plan" before correcting
  // itself — telling a paying user they were not one, for a second, every time.
  const planLabel=planLoading||plan==null?null:plan==="minister_plus"?"Minister+":plan==="pro"?"Pro":"Free";
  const [section,title]=routeNames[location.pathname] || [location.pathname.startsWith("/admin")?"Administration":"Workspace",location.pathname.startsWith("/admin")?"Management":"MinistryOS"];
  return <div className="ministry-app h-dvh md:overflow-hidden flex w-full">
    <MobileRouteSync /><AppSidebar />
    <div className="flex-1 flex flex-col min-w-0 md:h-dvh md:overflow-hidden">
      <header className="mos-topbar sticky top-0 z-30">
        <div className="mos-topbar-left"><SidebarTrigger className="text-[#87909e] hover:text-[#d5bb89] hover:bg-white/5" />
          {canGoBack && <button onClick={goBack} title={`Back to ${previousLabel}`} aria-label={`Back to ${previousLabel}`} className="hidden md:grid place-items-center w-8 h-8 rounded-md text-[#8c94a2] hover:text-white hover:bg-white/5"><ArrowLeft size={16} /></button>}
          <div className="mos-breadcrumb"><span>{section}</span><ChevronRight size={13} className="text-white/20" /><strong>{title}</strong></div>
        </div>
        <div className="mos-topbar-right"><LiveClock />{planLabel&&<Link to="/account" className="mos-plan">{planLabel} plan</Link>}<Link to="/account" className="mos-avatar" aria-label="Your profile">{profile?.avatar_url?<img src={profile.avatar_url} alt={displayName}/>:displayName.charAt(0).toUpperCase()}</Link></div>
      </header>
      <main id="main-content" data-workspace={location.pathname.split("/")[1]} className={`mos-app-main ${location.pathname.startsWith("/victory")?"mos-victory-surface":""} ${isViewportLocked?"is-locked flex-1 min-h-0 overflow-hidden":"flex-1 overflow-auto md:min-h-0"}`} style={isMobile?{paddingBottom:"calc(90px + env(safe-area-inset-bottom))"}:undefined}><Outlet /></main>
    </div><MobileBottomNav />
  </div>;
}
export default function AppLayout() {
  const isMobile=useIsMobile();
  return <MobileNavProvider><SidebarProvider defaultOpen={!isMobile} style={{"--sidebar-width":"252px","--sidebar-width-icon":"64px"} as CSSProperties}><LayoutShell /></SidebarProvider></MobileNavProvider>;
}

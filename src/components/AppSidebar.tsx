import {
  LayoutGrid, PenLine, Library, Lightbulb, BookMarked,
  FileText, Settings, Brain, Image, LayoutDashboard, Mic, ScrollText, LogOut, LogIn,
  TrendingUp, Zap, BookOpen, Waypoints, GitFork, ChevronsUp, User, Eye, Compass, Fingerprint, Sun,
  Home as HomeIcon, HandHeart, StickyNote, Anchor, Footprints, Swords, Anchor as AnchorIcon, Library as LibraryIcon
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useLocation, useNavigate } from "react-router-dom";
import flameLogo from "@/assets/flame-logo.webp";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { Button } from "@/components/ui/button";

interface NavItem {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  forceNavigate?: boolean;
}

const homeNav: NavItem[] = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutGrid },
  { title: "Journey Map", url: "/journey", icon: Compass },
];

const sermonWorkspace: NavItem[] = [
  { title: "Message Builder", url: "/sermons", icon: Mic, forceNavigate: true },
  { title: "My Sermons", url: "/sermons?view=drafts", icon: ScrollText, forceNavigate: true },
  { title: "Getting Started", url: "/sermons/getting-started", icon: Compass },
];

const voiceWorkspace: NavItem[] = [
  { title: "Voice Profile", url: "/voice-profile", icon: Mic },
  { title: "Improvement", url: "/sermons?view=improvement", icon: TrendingUp, forceNavigate: true },
];

const knowledgeNav: NavItem[] = [
  { title: "Knowledge Base", url: "/knowledge", icon: Brain },
];

const studyWorkspace: NavItem[] = [
  { title: "Bible Reader", url: "/bible", icon: BookOpen },
  { title: "Study Engine", url: "/study-engine", icon: Zap },
  { title: "Study Tools", url: "/study", icon: BookMarked },
  { title: "Notes & Workspace", url: "/notes", icon: FileText },
];

const libraryNav: NavItem[] = [
  { title: "Resource Library", url: "/library", icon: Library },
  { title: "Topics & Ideas", url: "/topics", icon: Lightbulb },
  { title: "Illustrations", url: "/illustrations", icon: Image },
];

// Intent-based order: Getting Started, Home, Foundation → Walk → Battles → Resources.
const victoryNav: NavItem[] = [
  { title: "Getting Started", url: "/victory/getting-started", icon: Compass },
  { title: "Victory Home", url: "/victory", icon: Sun },
  { title: "My Foundation", url: "/victory/foundation", icon: AnchorIcon },
  { title: "My Walk", url: "/victory/walk", icon: Footprints },
  { title: "My Battles", url: "/victory/battles", icon: Swords },
  { title: "My Resources", url: "/victory/resources", icon: LibraryIcon },
];

const systemNav: NavItem[] = [
  { title: "Settings", url: "/settings", icon: Settings },
  { title: "Admin", url: "/admin", icon: LayoutDashboard },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const isMobile = useIsMobile();
  // On mobile, collapsed icon strip must never appear — use offcanvas so the
  // sidebar fully hides when closed and only renders as the Sheet drawer
  // when the user explicitly opens it via the header trigger.
  const collapsed = !isMobile && state === "collapsed";
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { profile } = useProfile();
  const displayName = profile?.display_name || user?.user_metadata?.display_name || "Minister";
  const userEmail = user?.email || "";

  const isActive = (url: string) => {
    const [path, search] = url.split("?");
    if (search) {
      return location.pathname === path && location.search === `?${search}`;
    }
    return location.pathname === path && !location.search;
  };

  const renderGroup = (label: string, items: NavItem[]) => (
    <SidebarGroup key={label}>
      {!collapsed && (
        <SidebarGroupLabel className="text-sidebar-foreground/40 text-[10px] uppercase tracking-[0.18em] font-medium mb-1 px-3">
          {label}
        </SidebarGroupLabel>
      )}
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.title}>
              {item.forceNavigate ? (
                <SidebarMenuButton
                  isActive={isActive(item.url)}
                  onClick={() => navigate(item.url)}
                  className="cursor-pointer rounded-xl transition-all duration-200 h-9"
                >
                  <item.icon className="mr-2.5 h-4 w-4 shrink-0 opacity-60" />
                  {!collapsed && (
                    <span className="flex-1 text-[13px]">{item.title}</span>
                  )}
                </SidebarMenuButton>
              ) : (
                <SidebarMenuButton asChild isActive={isActive(item.url)}>
                  <NavLink
                    to={item.url}
                    end
                    className="rounded-xl transition-all duration-200 h-9"
                    activeClassName="bg-sidebar-accent text-sidebar-primary font-medium"
                  >
                    <item.icon className="mr-2.5 h-4 w-4 shrink-0 opacity-60" />
                    {!collapsed && (
                      <span className="flex-1 text-[13px]">{item.title}</span>
                    )}
                  </NavLink>
                </SidebarMenuButton>
              )}
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );

  return (
    <Sidebar collapsible={isMobile ? "offcanvas" : "icon"}>
      {/* Branding + User Info */}
      <div className="p-5 pb-4 border-b border-sidebar-border">
        <div className="flex items-center gap-2.5 mb-4">
          <img src={flameLogo} alt="MinistryOS" className="h-8 w-8 shrink-0 object-contain" />
          {!collapsed && (
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-sidebar-primary-foreground leading-tight">
                MinistryOS
              </span>
            </div>
          )}
        </div>
        {/* User info block */}
        {!collapsed && user && (
          <div className="bg-sidebar-accent rounded-xl px-3 py-2.5">
            <p className="text-[11px] font-medium text-sidebar-primary-foreground truncate">{displayName}</p>
            <p className="text-[10px] text-sidebar-foreground/50 truncate">{userEmail}</p>
          </div>
        )}
      </div>

      <SidebarContent className="pt-2 px-2">
        {renderGroup("Home", homeNav)}
        {renderGroup("Sermon Builder", sermonWorkspace)}
        {renderGroup("Voice & Training", voiceWorkspace)}
        {renderGroup("Knowledge", knowledgeNav)}
        {renderGroup("Study", studyWorkspace)}
        {renderGroup("Victory Assistant", victoryNav)}
        {renderGroup("Resources", libraryNav)}
        {renderGroup("System", systemNav)}
      </SidebarContent>

      {/* Footer */}
      {!collapsed && (
        <div className="p-4 border-t border-sidebar-border space-y-1.5">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-sidebar-foreground/60 hover:text-sidebar-primary-foreground text-xs rounded-xl h-9 hover:bg-sidebar-accent"
            onClick={() => navigate("/")}
          >
            <HomeIcon className="h-3.5 w-3.5 mr-2" /> Back to Home
          </Button>
          {user ? (
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-sidebar-primary-foreground bg-sidebar-accent hover:bg-sidebar-primary hover:text-sidebar-primary-foreground text-xs rounded-xl h-9"
              onClick={async () => { await signOut(); navigate("/"); }}
            >
              <LogOut className="h-3.5 w-3.5 mr-2" /> Sign Out
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-sidebar-primary-foreground bg-sidebar-accent hover:bg-sidebar-primary hover:text-sidebar-primary-foreground text-xs rounded-xl h-9"
              onClick={() => navigate("/auth")}
            >
              <LogIn className="h-3.5 w-3.5 mr-2" /> Sign In
            </Button>
          )}
        </div>
      )}
    </Sidebar>
  );
}

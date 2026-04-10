import {
  BookOpen, Home, PenTool, Library, Lightbulb, BookMarked,
  FileText, Settings, Brain, Image, LayoutDashboard, Mic, Plus, ScrollText, LogOut, LogIn,
  TrendingUp, Zap
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

interface NavItem {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  forceNavigate?: boolean;
}

const homeNav: NavItem[] = [
  { title: "Dashboard", url: "/dashboard", icon: Home },
];

const sermonWorkspace: NavItem[] = [
  { title: "Guided Builder", url: "/sermons", icon: Mic, forceNavigate: true },
  { title: "Quick Build", url: "/sermons?mode=quick", icon: Zap, forceNavigate: true },
  { title: "My Sermons", url: "/sermons?view=drafts", icon: ScrollText, forceNavigate: true },
];

const voiceWorkspace: NavItem[] = [
  { title: "Knowledge Base", url: "/knowledge", icon: Brain },
  { title: "Voice Profile", url: "/knowledge?tab=voice", icon: Mic, forceNavigate: true },
  { title: "Improvement", url: "/sermons?view=drafts", icon: TrendingUp, forceNavigate: true },
];

const studyWorkspace: NavItem[] = [
  { title: "Bible Reader", url: "/bible", icon: BookOpen },
  { title: "Study Tools", url: "/study", icon: BookMarked },
  { title: "Notes", url: "/notes", icon: FileText },
];

const libraryNav: NavItem[] = [
  { title: "Apostolic Resources", url: "/library", icon: Library },
  { title: "Topics & Ideas", url: "/topics", icon: Lightbulb },
  { title: "Illustrations", url: "/illustrations", icon: Image },
];

const systemNav: NavItem[] = [
  { title: "Settings", url: "/settings", icon: Settings },
  { title: "Admin", url: "/admin", icon: LayoutDashboard },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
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
        <SidebarGroupLabel className="text-sidebar-foreground/40 text-[10px] uppercase tracking-[0.15em] font-semibold mb-1">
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
                  className="cursor-pointer"
                >
                  <item.icon className="mr-2.5 h-4 w-4 shrink-0" />
                  {!collapsed && (
                    <span className="flex-1 text-sm">{item.title}</span>
                  )}
                  {!collapsed && item.badge && (
                    <span className="ml-auto text-[10px] font-bold bg-accent text-accent-foreground px-1.5 py-0.5 rounded-full leading-none">
                      {item.badge}
                    </span>
                  )}
                </SidebarMenuButton>
              ) : (
                <SidebarMenuButton asChild isActive={isActive(item.url)}>
                  <NavLink
                    to={item.url}
                    end
                    className="hover:bg-sidebar-accent/50 rounded-lg transition-colors"
                    activeClassName="bg-sidebar-accent text-sidebar-primary font-medium"
                  >
                    <item.icon className="mr-2.5 h-4 w-4 shrink-0" />
                    {!collapsed && (
                      <span className="flex-1 text-sm">{item.title}</span>
                    )}
                    {!collapsed && item.badge && (
                      <span className="ml-auto text-[10px] font-bold bg-accent text-accent-foreground px-1.5 py-0.5 rounded-full leading-none">
                        {item.badge}
                      </span>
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
    <Sidebar collapsible="icon">
      {/* Branding */}
      <div className="p-5 pb-4 border-b border-sidebar-border">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-sidebar-primary/20 flex items-center justify-center shrink-0">
            <BookOpen className="h-4.5 w-4.5 text-sidebar-primary" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-display text-base font-bold text-sidebar-foreground leading-tight">
                Apostolic Bible
              </span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-sidebar-primary font-semibold leading-tight">
                Preaching Lab
              </span>
            </div>
          )}
        </div>
      </div>

      <SidebarContent className="pt-2">
        {renderGroup("Home", homeNav)}
        {renderGroup("Sermon Builder", sermonWorkspace)}
        {renderGroup("Voice & Training", voiceWorkspace)}
        {renderGroup("Study", studyWorkspace)}
        {renderGroup("Resources", libraryNav)}
        {renderGroup("System", systemNav)}
      </SidebarContent>

      {/* Footer */}
      {!collapsed && (
        <div className="p-4 border-t border-sidebar-border space-y-2">
          {user ? (
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-sidebar-foreground/60 hover:text-sidebar-foreground text-xs"
              onClick={async () => { await signOut(); navigate("/"); }}
            >
              <LogOut className="h-3.5 w-3.5 mr-2" /> Sign Out
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-sidebar-foreground/60 hover:text-sidebar-foreground text-xs"
              onClick={() => navigate("/auth")}
            >
              <LogIn className="h-3.5 w-3.5 mr-2" /> Sign In
            </Button>
          )}
          <p className="text-[10px] text-sidebar-foreground/30 text-center">
            © 2026 Apostolic Bible App
          </p>
        </div>
      )}
    </Sidebar>
  );
}

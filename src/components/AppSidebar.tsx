import {
  BookOpen, Home, PenTool, Library, Lightbulb, BookMarked,
  FileText, Settings, Brain, Image, LayoutDashboard
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useLocation } from "react-router-dom";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const mainNav = [
  { title: "Dashboard", url: "/dashboard", icon: Home },
  { title: "Bible Reader", url: "/bible", icon: BookOpen },
  { title: "Study Tools", url: "/study", icon: BookMarked },
];

const ministryNav = [
  { title: "Sermon Builder", url: "/sermons", icon: PenTool },
  { title: "Knowledge Base", url: "/knowledge", icon: Brain },
  { title: "Topics & Ideas", url: "/topics", icon: Lightbulb },
  { title: "Illustrations", url: "/illustrations", icon: Image },
];

const libraryNav = [
  { title: "Apostolic Library", url: "/library", icon: Library },
  { title: "Notes & Workspace", url: "/notes", icon: FileText },
];

const settingsNav = [
  { title: "Settings", url: "/settings", icon: Settings },
  { title: "Admin", url: "/admin", icon: LayoutDashboard },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path;

  const renderGroup = (label: string, items: typeof mainNav) => (
    <SidebarGroup key={label}>
      {!collapsed && <SidebarGroupLabel className="text-sidebar-foreground/50 text-xs uppercase tracking-wider">{label}</SidebarGroupLabel>}
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton asChild isActive={isActive(item.url)}>
                <NavLink to={item.url} end className="hover:bg-sidebar-accent/50" activeClassName="bg-sidebar-accent text-sidebar-primary font-medium">
                  <item.icon className="mr-2 h-4 w-4" />
                  {!collapsed && <span>{item.title}</span>}
                </NavLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );

  return (
    <Sidebar collapsible="icon">
      <div className="p-4 flex items-center gap-2 border-b border-sidebar-border">
        <BookOpen className="h-6 w-6 text-sidebar-primary shrink-0" />
        {!collapsed && <span className="font-display text-lg font-bold text-sidebar-foreground">Apostolic</span>}
      </div>
      <SidebarContent>
        {renderGroup("Main", mainNav)}
        {renderGroup("Ministry", ministryNav)}
        {renderGroup("Resources", libraryNav)}
        {renderGroup("System", settingsNav)}
      </SidebarContent>
    </Sidebar>
  );
}

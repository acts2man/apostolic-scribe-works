import { LayoutGrid, PenLine, Library, Lightbulb, BookMarked, FileText, Settings, Brain, Image, LayoutDashboard, Mic, ScrollText, LogOut, LogIn, TrendingUp, BookOpen, Compass, Home, Anchor, Footprints, GitFork, ChevronDown, Plus, UserCircle } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { MinistryBrand } from "./SiteNav";
import flameLogo from "@/assets/flame-logo.webp";
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { Button } from "@/components/ui/button";
type NavItem={title:string;url:string;icon:typeof BookOpen;forceNavigate?:boolean};
const home:NavItem[]=[{title:"Overview",url:"/dashboard",icon:LayoutGrid},{title:"Journey map",url:"/journey",icon:Compass}];
const groups:{label:string;number:string;items:NavItem[]}[]=[
  {label:"Study",number:"01",items:[{title:"Bible Reader",url:"/bible",icon:BookOpen},{title:"Study Engine",url:"/study-engine",icon:BookMarked},{title:"Study Tools",url:"/study",icon:Compass},{title:"Notes & Workspace",url:"/notes",icon:FileText}]},
  {label:"Preach",number:"02",items:[{title:"Message Builder",url:"/sermons",icon:PenLine,forceNavigate:true},{title:"My sermons",url:"/sermons?view=drafts",icon:ScrollText,forceNavigate:true},{title:"Voice Profile",url:"/voice-profile",icon:Mic},{title:"Improvement",url:"/sermons?view=improvement",icon:TrendingUp,forceNavigate:true},{title:"Knowledge Base",url:"/knowledge",icon:Brain},{title:"Getting started",url:"/sermons/getting-started",icon:Compass}]},
  {label:"Walk in victory",number:"03",items:[{title:"Victory home",url:"/victory",icon:Anchor},{title:"My Foundation",url:"/victory/foundation",icon:Anchor},{title:"My Walk",url:"/victory/walk",icon:Footprints},{title:"My Battles",url:"/victory/battles",icon:GitFork},{title:"My Resources",url:"/victory/resources",icon:Library},{title:"Getting started",url:"/victory/getting-started",icon:Compass}]},
  {label:"Resources",number:"",items:[{title:"Resource Library",url:"/library",icon:Library},{title:"Topics & Ideas",url:"/topics",icon:Lightbulb},{title:"Illustrations",url:"/illustrations",icon:Image}]},
];
export function AppSidebar() {
  const {state}=useSidebar();const isMobile=useIsMobile();const collapsed=!isMobile&&state==="collapsed";
  const location=useLocation();const navigate=useNavigate();const {user,signOut}=useAuth();const {profile}=useProfile();const {isAdmin,isLoading:adminLoading}=useIsAdmin();
  const displayName=profile?.display_name||user?.user_metadata?.display_name||"Minister";
  const isActive=(url:string)=>{const[path,search]=url.split("?");return location.pathname===path&&(search?location.search===`?${search}`:!location.search);};
  const menu=(items:NavItem[])=><SidebarMenu>{items.map(item=><SidebarMenuItem key={item.url}><SidebarMenuButton asChild isActive={isActive(item.url)} tooltip={item.title}><NavLink to={item.url} end activeClassName="text-sidebar-primary" onClick={item.forceNavigate?(e)=>{e.preventDefault();navigate(item.url);}:undefined}><item.icon/>{!collapsed&&<span>{item.title}</span>}</NavLink></SidebarMenuButton></SidebarMenuItem>)}</SidebarMenu>;
  return <Sidebar collapsible={isMobile?"offcanvas":"icon"}>
    <div className={collapsed?"px-4 py-7 border-b border-white/5":"mos-sidebar-brand"}>{collapsed?<Link to="/" aria-label="MinistryOS home"><img src={flameLogo} alt="" className="w-8 h-9 object-contain"/></Link>:<MinistryBrand/>}</div>
    {!collapsed&&<div className="mos-sidebar-home"><Link to="/sermons"><Plus/><span>New message</span></Link></div>}
    <SidebarContent className="pt-3 px-1">
      <SidebarGroup><SidebarGroupContent>{menu(adminLoading?home:isAdmin?[{title:"Admin",url:"/admin",icon:LayoutDashboard},...home]:home)}</SidebarGroupContent></SidebarGroup>
      {groups.map(group=>{const active=group.items.some(i=>isActive(i.url));return <SidebarGroup key={group.label}>
        {collapsed?menu(group.items):<Collapsible key={`${group.label}-${active}`} defaultOpen={active||group.label==="Study"||location.pathname==="/dashboard"&&group.label==="Preach"} className="mos-nav-group">
          <CollapsibleTrigger className="mos-nav-group-trigger"><span className="mos-nav-group-num">{group.number}</span><span>{group.label}</span><ChevronDown size={13}/></CollapsibleTrigger>
          <CollapsibleContent><SidebarGroupContent>{menu(group.items)}</SidebarGroupContent></CollapsibleContent>
        </Collapsible>}
      </SidebarGroup>;})}
      <SidebarGroup><SidebarGroupContent>{menu([{title:"My Account",url:"/account",icon:UserCircle},{title:"Settings",url:"/settings",icon:Settings}])}</SidebarGroupContent></SidebarGroup>
    </SidebarContent>
    {!collapsed&&<div className="mos-sidebar-footer">{user&&<div className="mos-sidebar-person"><div>{displayName.charAt(0).toUpperCase()}</div><div className="min-w-0"><strong>{displayName}</strong><p>{user.email}</p></div></div>}<div className="flex gap-2"><Button variant="ghost" size="sm" className="flex-1 text-[#8b94a1] hover:text-white hover:bg-white/5 gap-2 text-xs" onClick={()=>navigate("/")}><Home size={14}/>Home</Button>{user?<Button variant="ghost" size="sm" className="flex-1 text-[#8b94a1] hover:text-white hover:bg-white/5 gap-2 text-xs" onClick={async()=>{await signOut();navigate("/");}}><LogOut size={14}/>Sign out</Button>:<Button variant="ghost" size="sm" className="flex-1 text-[#cbb58b] hover:text-white hover:bg-white/5 gap-2 text-xs" onClick={()=>navigate("/auth")}><LogIn size={14}/>Sign in</Button>}</div></div>}
  </Sidebar>;
}

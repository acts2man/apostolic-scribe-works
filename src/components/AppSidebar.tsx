import { planLabel as planLabelOf } from "@/data/plans";
import { LayoutGrid, PenLine, Library, Lightbulb, FileText, Settings, Brain, Image, LayoutDashboard, ScrollText, LogOut, LogIn, BookOpen, Compass, Home, Anchor, Footprints, Zap, Flame, ArrowLeft, PanelLeftClose, PanelLeftOpen, BrickWall, Swords, Moon, Users, Sparkles, UserCircle, LifeBuoy, Gift } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useSidebar } from "@/components/ui/sidebar";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useSubscription } from "@/hooks/useSubscription";
import { areaOf, useAccess } from "@/hooks/useAccess";
import { CreditPill } from "@/components/credits/CreditPill";
import { useNavigationHistory } from "@/contexts/NavigationHistoryContext";
import { useMyUnreadSupport } from "@/hooks/useSupport";
import "@/styles/app/help.css";

type NavItem = { title: string; url: string; icon: typeof BookOpen; forceNavigate?: boolean };
export const NAV_GROUPS: { label: string; number: string; items: NavItem[] }[] = [
  { label: "Study", number: "01", items: [
    { title: "Getting started", url: "/study/getting-started", icon: Compass },
    { title: "Bible Reader", url: "/bible", icon: BookOpen }, { title: "Study Engine", url: "/study-engine", icon: Zap },
    { title: "Verse Reference", url: "/study", icon: Compass }, { title: "Notes & Workspace", url: "/notes", icon: FileText }] },
  { label: "Preach", number: "02", items: [
    { title: "Getting started", url: "/sermons/getting-started", icon: Compass }, { title: "Message Builder", url: "/sermons", icon: PenLine, forceNavigate: true },
    { title: "My sermons", url: "/sermons?view=drafts", icon: ScrollText, forceNavigate: true }, { title: "Knowledge Base", url: "/knowledge", icon: Brain }] },
  { label: "Walk in Victory", number: "03", items: [
    { title: "Getting started", url: "/victory/getting-started", icon: Compass }, { title: "Today", url: "/victory", icon: Home },
    { title: "The Wall", url: "/victory/wall", icon: BrickWall }, { title: "Armory", url: "/victory/armory", icon: Swords },
    { title: "Night Ride", url: "/victory/ride", icon: Moon }, { title: "Foundation", url: "/victory/foundation", icon: Anchor },
    { title: "Assembly", url: "/victory/assembly", icon: Users }, { title: "My Walk", url: "/victory/walk", icon: Footprints }] },
  { label: "Resources", number: "", items: [
    { title: "Resource Library", url: "/library", icon: Library }, { title: "Topics & Ideas", url: "/topics", icon: Lightbulb }, { title: "Illustrations", url: "/illustrations", icon: Image }] },
];
/** The menu groups and items a member's plan opens. Empty groups are dropped. */
export function visibleNavGroups(access: ReturnType<typeof useAccess>) {
  return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => { const a = areaOf(i.url); return !a || access[a]; }) }))
    .filter((g) => g.items.length > 0)
    // Number the pillars that remain 01, 02… so a Believer does not see 01 then 03.
    .map((g, i, all) => (g.number ? { ...g, number: String(all.slice(0, i + 1).filter((x) => x.number).length).padStart(2, "0") } : g));
}
export const initialsOf = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "M";
const ROLE_LABEL: Record<string, string> = { minister: "Minister", general_user: "Member" };

/** The dark rail down the side of every app screen on a tablet or wider. Phones use the dock instead. */
export function AppSidebar() {
  const { state, toggleSidebar } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation(); const navigate = useNavigate();
  const { user, signOut } = useAuth(); const { profile } = useProfile();
  const { isAdmin, isLoading: adminLoading } = useIsAdmin();
  const { plan, isLoading: planLoading } = useSubscription();
  const { canGoBack, previousLabel, goBack } = useNavigationHistory();
  // An unnamed page has the label "Back"; never show "Back to Back".
  const backText = previousLabel === "Back" ? "Back" : `Back to ${previousLabel}`;
  const access = useAccess();
  const { data: helpUnread } = useMyUnreadSupport();
  // A plan sees only what it can use: no preaching on Believer or Free, no Study Engine on Free,
  // no Walk in Victory without the add-on. Nothing gated is drawn while the plan is loading.
  const visibleGroups = visibleNavGroups(access);
  const displayName = profile?.display_name || user?.user_metadata?.display_name || "Minister";
  // Nothing rather than a guess while the plan is unknown: a wrong label is worse than an absent one.
  const planLabel = planLoading || plan == null ? null : planLabelOf(plan);
  // The builder answers at several addresses; the rail lights Message Builder for all of them.
  const BUILDER_ALIASES = ["/message-builder", "/messages", "/sermon-builder"];
  const isActive = (url: string) => {
    const [path, search] = url.split("?");
    const here = url === "/sermons" && BUILDER_ALIASES.includes(location.pathname) ? "/sermons" : location.pathname;
    return here === path && (search ? location.search === `?${search}` : !location.search);
  };
  const item = (i: NavItem) => (
    <Link key={i.url} to={i.url} className="mos-rail-it" title={collapsed ? i.title : undefined} aria-current={isActive(i.url) ? "page" : undefined}
      onClick={i.forceNavigate ? (e) => { e.preventDefault(); navigate(i.url); } : undefined}>
      <i.icon /><span>{i.title}</span>
    </Link>
  );
  return (
    <aside className="mos-rail" data-collapsed={collapsed} aria-label="MinistryOS">
      <div className="mos-rail-brand">
        <Link to="/dashboard" className="mos-rail-mark" aria-label="MinistryOS overview"><span className="mos-rail-glyph"><Flame /></span><b>MinistryOS</b></Link>
        <button type="button" className="mos-rail-fold" onClick={toggleSidebar} aria-label={collapsed ? "Show the menu" : "Hide the menu"} title={collapsed ? "Show the menu" : "Hide the menu"}>{collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}</button>
      </div>
      <CreditPill variant="rail" />
      <nav>
        {canGoBack && <button type="button" className="mos-rail-it mos-rail-back" onClick={goBack} title={backText}><ArrowLeft /><span>{backText}</span></button>}
        {item({ title: "Overview", url: "/dashboard", icon: LayoutGrid })}
        {!adminLoading && isAdmin && item({ title: "Admin", url: "/admin", icon: LayoutDashboard })}
        {visibleGroups.map((g) => (
          <div key={g.label} className="mos-rail-group">
            <p className="mos-rail-grp">{g.number && <i>{g.number}</i>}<span>{g.label}</span></p>
            {g.items.map(item)}
          </div>
        ))}
        <div className="mos-rail-group">
          {item({ title: "Your plan", url: "/account/plan", icon: Sparkles })}
          {item({ title: "My account", url: "/account", icon: UserCircle })}
          {item({ title: "Refer & earn", url: "/account/referrals", icon: Gift })}
          <Link to="/help" className="mos-rail-it" title={collapsed ? "Help" : undefined} aria-current={location.pathname.startsWith("/help") ? "page" : undefined}>
            <LifeBuoy /><span>Help</span>{!!helpUnread && <i className="mos-help-badge" aria-label={`${helpUnread} new ${helpUnread === 1 ? "reply" : "replies"}`} />}
          </Link>
        </div>
      </nav>
      <div className="mos-rail-me">
        {user ? (
          <>
            <Link to="/account" className="mos-rail-who" title="My account">
              <span className="mos-rail-avatar">{profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : initialsOf(displayName)}</span>
              <span className="mos-rail-name"><strong>{displayName}</strong><small>{[ROLE_LABEL[profile?.role ?? ""], planLabel && `${planLabel} plan`].filter(Boolean).join(" · ") || user.email}</small></span>
            </Link>
            <Link to="/settings" className="mos-rail-x" aria-label="Settings" title="Settings" aria-current={location.pathname === "/settings" ? "page" : undefined}><Settings /></Link>
            <button type="button" className="mos-rail-x" aria-label="Sign out" title="Sign out" onClick={async () => { await signOut(); navigate("/"); }}><LogOut /></button>
          </>
        ) : (
          <Link to="/auth" className="mos-rail-it"><LogIn /><span>Sign in</span></Link>
        )}
      </div>
    </aside>
  );
}

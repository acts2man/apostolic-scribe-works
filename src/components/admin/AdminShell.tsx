import { NavLink, Outlet, Link } from "react-router-dom";
import {
  LayoutDashboard, Users, BarChart3, DollarSign, KeyRound,
  BookOpen, ShieldCheck, FileText, Mic, ArrowLeft, Menu, X, AlertTriangle, LifeBuoy, Bot, Eye, Gift, GraduationCap, Video } from "lucide-react";
import { useAdminSupportUnread } from "@/hooks/useAiDeveloper";
import { Suspense, useState } from "react";
import { cn } from "@/lib/utils";
import { ViewAsPicker } from "@/components/viewas/ViewAs";

type NavItem = { to: string; label: string; icon: React.ElementType; end?: boolean; badge?: "support" };

const SECTIONS: { heading: string; items: NavItem[] }[] = [
  {
    heading: "Overview",
    items: [
      { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    heading: "Support",
    items: [
      { to: "/admin/support", label: "Support", icon: LifeBuoy, badge: "support" },
      { to: "/admin/ai-developer", label: "AI Developer", icon: Bot },
    ],
  },
  {
    heading: "Operations",
    items: [
      { to: "/admin/users", label: "Users", icon: Users },
      { to: "/admin/referrals", label: "Affiliates", icon: Gift },
      { to: "/admin/founders", label: "Founding testers", icon: Video },
      { to: "/admin/skool", label: "Skool members", icon: GraduationCap },
      { to: "/admin/costs", label: "API Costs", icon: DollarSign },
      { to: "/admin/keys", label: "API Keys", icon: KeyRound },
      { to: "/admin/audit", label: "System Audit", icon: ShieldCheck },
      { to: "/admin/errors", label: "Errors", icon: AlertTriangle },
      { to: "/admin/view-as", label: "View As log", icon: Eye },
    ],
  },
  {
    heading: "Content",
    items: [
      { to: "/admin/content", label: "Resources & Authors", icon: BookOpen },
      { to: "/admin/area-teachings", label: "Area Teachings", icon: FileText },
      { to: "/admin/guide", label: "Victory Guide", icon: Mic },
      { to: "/admin/message-guide", label: "Message Guide", icon: Mic },
    ],
  },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { data: supportUnread } = useAdminSupportUnread();
  return (
    <nav className="px-3 py-4 space-y-6">
      {SECTIONS.map((section) => (
        <div key={section.heading}>
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
            {section.heading}
          </p>
          <div className="space-y-0.5">
            {section.items.map(({ to, label, icon: Icon, end, badge }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                    isActive
                      ? "bg-accent/15 text-accent font-medium"
                      : "text-foreground/70 hover:bg-muted hover:text-foreground"
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
                {badge === "support" && !!supportUnread && (
                  <span className="ml-auto rounded-full bg-accent px-1.5 text-[11px] font-semibold text-accent-foreground">{supportUnread}</span>
                )}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

export default function AdminShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [picker, setPicker] = useState(false);
  const viewAsButton = (
    <button type="button" onClick={() => { setMobileOpen(false); setPicker(true); }}
      className="w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm text-foreground/70 hover:bg-muted hover:text-foreground transition-colors">
      <Eye className="h-4 w-4 shrink-0" />
      View as a member
    </button>
  );

  return (
    <div className="dark flex min-h-screen bg-background text-foreground">
      {/* Desktop sidebar */}
      {/* Sticky and screen-high, so the menu (and the two buttons right under its last item) stays put
          however long the page is. It used to stretch with the page, which pushed the buttons to its foot. */}
      <aside className="hidden md:flex sticky top-0 h-screen self-start w-60 shrink-0 flex-col overflow-y-auto border-r border-border bg-card">
        <div className="px-5 py-5 border-b border-border">
          <p className="font-serif text-lg text-accent leading-tight">Admin</p>
          <p className="text-xs text-muted-foreground mt-0.5">MinistryOS</p>
        </div>
        <NavLinks />
        <div className="border-t border-border mx-3 pt-3 pb-4">
          {viewAsButton}
          <Link
            to="/dashboard"
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-foreground/70 hover:bg-muted hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            Back to the app
          </Link>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 flex flex-col overflow-y-auto border-r border-border bg-card">
            <div className="flex items-center justify-between px-5 py-5 border-b border-border">
              <div>
                <p className="font-serif text-lg text-accent leading-tight">Admin</p>
                <p className="text-xs text-muted-foreground mt-0.5">MinistryOS</p>
              </div>
              <button onClick={() => setMobileOpen(false)} aria-label="Close menu">
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>
            <NavLinks onNavigate={() => setMobileOpen(false)} />
            <div className="border-t border-border mx-3 pt-3 pb-4">
              {viewAsButton}
              <Link
                to="/dashboard"
                className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-foreground/70 hover:bg-muted"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                Back to the app
              </Link>
            </div>
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="md:hidden flex items-center gap-3 border-b border-border bg-card px-4 py-3">
          <button onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5 text-muted-foreground" />
          </button>
          <span className="font-serif text-accent">Admin</span>
        </header>
        <main className="flex-1 min-w-0 px-5 py-6 md:px-8 md:py-8">
          <Suspense fallback={null}><Outlet /></Suspense>
        </main>
      </div>
      <ViewAsPicker open={picker} onOpenChange={setPicker} />
    </div>
  );
}

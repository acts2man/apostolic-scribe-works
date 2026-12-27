import { useEffect, useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  LayoutGrid,
  BookOpen,
  Search,
  Mic,
  Menu,
  Brain,
  BookMarked,
  FileText,
  NotebookPen,
  Settings,
  LogOut,
  DoorOpen,
  X,
  Shield,
  ChevronRight,
  ArrowLeft,
  MessageSquare,
  History,
  Type,
  Link2,
  ChevronUp,
  Presentation,
  ListTree,
  ScrollText,
  Home,
  Anchor,
  Footprints,
  Swords,
  BookOpenCheck,
  PenLine,
  BrickWall,
  TrendingUp,
  Ellipsis,
  Zap,
  Compass,
  Library,
  Lightbulb,
  Image,
  UserCircle,
  LogIn,
  Languages,
  Flame,
  Map as MapIcon,
  LifeBuoy, Gift } from "lucide-react";
import { useMyUnreadSupport } from "@/hooks/useSupport";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useMobileNav, type SectionKey } from "@/contexts/MobileNavContext";
import { areaOf, useAccess } from "@/hooks/useAccess";

interface TabItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
  active?: boolean;
  isBack?: boolean;
}

type DockKey = "study" | "preach" | "walk" | "more";
interface DockItem {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  sub: string;
  url?: string;
  go: () => void | Promise<void>;
  danger?: boolean;
}

export default function MobileBottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const nav = useMobileNav();
  const { isAdmin } = useIsAdmin();
  const { data: helpUnread } = useMyUnreadSupport();
  // Pillars and tools a member's plan does not include are not drawn (see useAccess).
  const access = useAccess();
  const allowed = (url?: string) => { const a = url ? areaOf(url) : null; return !a || access[a]; };

  // Which menu is up from the dock, if any: one per pillar, plus "more".
  const [sheet, setSheet] = useState<DockKey | null>(null);
  const [moreDropdownOpen, setMoreDropdownOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // For animation: track which set of tabs is rendering
  const [animKey, setAnimKey] = useState(0);
  const lastLevelRef = useRef(nav.currentLevel);
  const lastSectionRef = useRef<SectionKey>(nav.currentSection);

  useEffect(() => {
    if (
      lastLevelRef.current !== nav.currentLevel ||
      lastSectionRef.current !== nav.currentSection
    ) {
      setAnimKey((k) => k + 1);
      lastLevelRef.current = nav.currentLevel;
      lastSectionRef.current = nav.currentSection;
    }
  }, [nav.currentLevel, nav.currentSection]);

  // Close menus on route change
  useEffect(() => {
    setSheet(null);
    setMoreDropdownOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSheet(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheet]);

  // Opening the Reader or the Message Builder by any route puts its own bar on the dock;
  // My Sermons and other pages go back to the pillars.
  useEffect(() => {
    const builder = (location.pathname === "/message-builder" || location.pathname === "/sermons" || location.pathname === "/messages" || location.pathname === "/sermon-builder") && !location.search.includes("view=");
    if (location.pathname === "/bible" && (nav.currentLevel !== 2 || nav.currentSection !== "bible")) nav.enterSection("bible");
    else if (builder && (nav.currentLevel !== 2 || nav.currentSection !== "message")) nav.enterSection("message");
    else if (!builder && nav.currentSection === "message" && !location.pathname.startsWith("/manuscript")) nav.goHome();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.search]);

  // Auto-enter Victory section when on /victory/*
  useEffect(() => {
    const onVictory = location.pathname === "/victory" || location.pathname.startsWith("/victory/");
    if (onVictory && (nav.currentLevel !== 2 || nav.currentSection !== "victory")) {
      nav.enterSection("victory");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // Detect on-screen keyboard
  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;
    const vv = window.visualViewport;
    const onResize = () => setKeyboardOpen(vv.height < window.innerHeight * 0.75);
    vv.addEventListener("resize", onResize);
    onResize();
    return () => vv.removeEventListener("resize", onResize);
  }, []);

  // Long press handler for back -> go home
  const longPressTimer = useRef<number | null>(null);
  const handleBackPressStart = () => {
    longPressTimer.current = window.setTimeout(() => {
      nav.goHome();
      navigate("/dashboard");
      longPressTimer.current = null;
    }, 600);
  };
  const handleBackPressEnd = (didTap: boolean) => {
    if (longPressTimer.current !== null) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
      if (didTap) nav.goBack();
    }
  };

  if (keyboardOpen) return null;

  // ----- Build tab arrays per level -----
  const isPathMatch = (...prefixes: string[]) =>
    prefixes.some((p) => location.pathname === p || location.pathname.startsWith(p + "/"));

  // Level 1 is the three pillars. Home goes straight there; the others raise a
  // menu of that pillar's tools, so nothing is more than two taps away.
  const inStudy = isPathMatch("/bible", "/study-engine", "/study-builder", "/study", "/notes");
  const inPreach = isPathMatch("/sermons", "/message-builder", "/messages", "/knowledge");
  const inWalk = isPathMatch("/victory");
  const level1Tabs: TabItem[] = [
    { id: "home", label: "Home", icon: Home, onClick: () => { setSheet(null); navigate("/dashboard"); }, active: !sheet && (location.pathname === "/" || location.pathname === "/dashboard") },
    { id: "study", label: "Study", icon: BookOpen, onClick: () => setSheet(sheet === "study" ? null : "study"), active: sheet ? sheet === "study" : inStudy },
    { id: "preach", label: "Preach", icon: PenLine, onClick: () => setSheet(sheet === "preach" ? null : "preach"), active: sheet ? sheet === "preach" : inPreach },
    { id: "walk", label: "Walk", icon: BrickWall, onClick: () => setSheet(sheet === "walk" ? null : "walk"), active: sheet ? sheet === "walk" : inWalk },
    { id: "more", label: "More", icon: Ellipsis, onClick: () => setSheet(sheet === "more" ? null : "more"), active: sheet === "more" },
  ].filter((t) => (t.id === "preach" ? access.preach : t.id === "walk" ? access.victory : true));

  const at = (url: string) => { const [path, search] = url.split("?"); return location.pathname === path && (search ? location.search === `?${search}` : !location.search); };
  const to = (url: string, section?: Exclude<SectionKey, null>) => () => { if (section) nav.enterSection(section); navigate(url); };
  const DOCK: Record<DockKey, { n: string; name: string; items: DockItem[] }> = {
    study: { n: "01", name: "Study", items: [
      { icon: Compass, title: "Getting started", sub: "Two short videos, and how to study here", url: "/study/getting-started", go: to("/study/getting-started") },
      { icon: BookOpen, title: "Bible Reader", sub: "Read, with the map and the Greek beside you", url: "/bible", go: to("/bible", "bible") },
      { icon: Zap, title: "Study Engine", sub: "Follow a verse, a word or a theme all the way down", url: "/study-engine", go: to("/study-engine", "study") },
      { icon: NotebookPen, title: "Study Builder", sub: "Create your own Bible study, with handouts", url: "/study-builder", go: to("/study-builder") },
      { icon: Compass, title: "Verse Reference", sub: "Cross-references, translations, word chains", url: "/study", go: to("/study") },
      { icon: FileText, title: "Notes & Workspace", sub: "Keep the thoughts worth coming back to", url: "/notes", go: to("/notes") },
    ] },
    preach: { n: "02", name: "Preach", items: [
      { icon: Compass, title: "Getting started", sub: "How a message comes together here", url: "/sermons/getting-started", go: to("/sermons/getting-started") },
      { icon: PenLine, title: "Message Builder", sub: "Bring the burden. Find the thread.", url: "/message-builder", go: to("/message-builder", "message") },
      { icon: ScrollText, title: "My sermons", sub: "Every message, idea to finished", url: "/sermons?view=drafts", go: to("/sermons?view=drafts") },
      { icon: Brain, title: "Knowledge Base", sub: "The messages that teach the system your voice", url: "/knowledge", go: to("/knowledge") },
    ] },
    walk: { n: "03", name: "Walk in Victory", items: [
      { icon: Compass, title: "Getting started", sub: "What ruling your spirit asks of you", url: "/victory/getting-started", go: to("/victory/getting-started") },
      { icon: Home, title: "Today", sub: "The goal, your strength, and your check-in", url: "/victory", go: to("/victory", "victory") },
      { icon: BrickWall, title: "My Wall", sub: "A brick for every gate you hold", url: "/victory/wall", go: to("/victory/wall", "victory") },
      { icon: TrendingUp, title: "Progress", sub: "Your week: strong points, weak points, next steps", url: "/victory/progress", go: to("/victory/progress", "victory") },
    ] },
    more: { n: "", name: "More", items: [
      ...(isAdmin ? [{ icon: Shield, title: "Admin", sub: "People, costs and content", url: "/admin", go: to("/admin") }] : []),
      { icon: Library, title: "Resource Library", sub: "Studies, handbooks and handouts", url: "/library", go: to("/library") },
      { icon: Lightbulb, title: "Topics & Ideas", sub: "Seeds for messages you haven’t written yet", url: "/topics", go: to("/topics") },
      { icon: Image, title: "Illustrations", sub: "Stories and pictures that carry a point", url: "/illustrations", go: to("/illustrations") },
      { icon: UserCircle, title: "My Account", sub: "Your plan, billing, credits and usage", url: "/account", go: to("/account") },
      { icon: Gift, title: "Affiliate program", sub: "Share MinistryOS, earn cash or credits", url: "/account/referrals", go: to("/account/referrals") },
      { icon: Settings, title: "Settings", sub: "Your profile and how you preach", url: "/settings", go: to("/settings") },
      { icon: LifeBuoy, title: "Help", sub: helpUnread ? "You have a new reply" : "Ask a question or report a problem", url: "/help", go: to("/help") },
      user
        ? { icon: LogOut, title: "Sign out", sub: user.email ?? "", danger: true, go: async () => { await signOut(); navigate("/"); } }
        : { icon: LogIn, title: "Sign in", sub: "Open your workspace", url: "/auth", go: to("/auth") },
    ] },
  };

  // Level 2 — Study  (order: Engine · Chat · Tools · Notes)
  const studyL2Tabs: TabItem[] = [
    {
      id: "engine",
      label: "Engine",
      icon: Brain,
      onClick: () => {
        nav.setLastTab("study", "/study-engine");
        navigate("/study-engine");
      },
      active: location.pathname === "/study" || location.pathname.startsWith("/study-engine"),
    },
    {
      id: "chat",
      label: "Chat",
      icon: MessageSquare,
      onClick: () => {
        // If we're not in the engine, go there first so the chat panel can open
        if (!location.pathname.startsWith("/study-engine")) {
          navigate("/study-engine");
        }
        nav.emitIntent("open-study-chat");
      },
    },
    {
      id: "tools",
      label: "Tools",
      icon: BookMarked,
      onClick: () => {
        nav.setLastTab("study", "/study");
        navigate("/study");
      },
      active: location.pathname === "/study",
    },
    {
      id: "notes",
      label: "Notes",
      icon: FileText,
      onClick: () => {
        nav.setLastTab("study", "/notes");
        navigate("/notes");
      },
      active: location.pathname.startsWith("/notes"),
    },
  ];

  // Level 2 — Bible
  // The Reader's own bar, as in the design: Text, Greek, Map, History. The
  // assistant is the ask bar the Reader draws above this; Notes is in its tools sheet.
  const bibleL2Tabs: TabItem[] = [
    { id: "text", label: "Text", icon: Type, onClick: () => nav.emitIntent("bible-settings") },
    { id: "greek", label: "Greek", icon: Languages, onClick: () => nav.emitIntent("bible-interlinear") },
    { id: "map", label: "Map", icon: MapIcon, onClick: () => nav.emitIntent("bible-map") },
    { id: "history", label: "History", icon: History, onClick: () => nav.emitIntent("bible-history") },
  ];

  // Level 2 — Message
  // The Message Builder's own bar, as in the design: Assistant, Outline, Preach, More.
  // My Sermons (?view=drafts) keeps the pillar dock; this bar is for the builder itself.
  const messageL2Tabs: TabItem[] = [
    { id: "assistant", label: "Assistant", icon: MessageSquare, onClick: () => nav.emitIntent("msg-tab:assistant") },
    { id: "outline", label: "Outline", icon: ListTree, onClick: () => nav.emitIntent("msg-tab:outline") },
    { id: "preach", label: "Preach", icon: BookOpenCheck, onClick: () => nav.emitIntent("msg-tab:preach") },
    { id: "more", label: "More", icon: Ellipsis, onClick: () => nav.emitIntent("msg-tab:more") },
  ];

  // Level 2 — Victory  (intent order: Home · Foundation · Walk · Battles · Resources)
  // Victory's own bar (redesign 2026-12-18): Today, Wall, Michael in the middle, Progress, More.
  // Victory's tabs replace the page, so Back (the phone's own) goes up, not sideways.
  const vicGo = (url: string) => () => { nav.setLastTab("victory", url); navigate(url, { replace: location.pathname !== url && location.pathname.startsWith("/victory") }); };
  const victoryL2Tabs: TabItem[] = [
    { id: "today", label: "Today", icon: Home, onClick: vicGo("/victory"), active: location.pathname === "/victory" },
    { id: "wall", label: "Wall", icon: BrickWall, onClick: vicGo("/victory/wall"), active: location.pathname.startsWith("/victory/wall") },
    { id: "michael", label: "Michael", icon: Flame, onClick: () => nav.emitIntent("victory-michael") },
    { id: "progress", label: "Progress", icon: TrendingUp, onClick: vicGo("/victory/progress"), active: location.pathname.startsWith("/victory/progress") },
    { id: "more", label: "More", icon: Ellipsis, onClick: () => nav.emitIntent("victory-more"),
      active: ["/victory/armory", "/victory/foundation"].some((u) => location.pathname.startsWith(u)) },
  ];

  // Level 3 — Study Engine results
  const studyL3PrimaryTabs: TabItem[] = [
    {
      id: "commentary",
      label: "Commentary",
      icon: FileText,
      onClick: () => nav.emitIntent("study-tab:commentary"),
    },
    {
      id: "greek",
      label: "Greek",
      icon: Type,
      onClick: () => nav.emitIntent("study-tab:greek"),
    },
    {
      id: "crossref",
      label: "Cross Ref",
      icon: Link2,
      onClick: () => nav.emitIntent("study-tab:crossref"),
    },
  ];
  const studyL3MoreItems: { label: string; intent: string }[] = [
    { label: "Doctrinal", intent: "study-tab:doctrinal" },
    { label: "Topical Chains", intent: "study-tab:topical" },
    { label: "Word Chain", intent: "study-tab:word-chain" },
    { label: "Doctrine", intent: "study-tab:doctrine" },
    { label: "Translations", intent: "study-tab:translations" },
    { label: "Perspectives", intent: "study-tab:perspectives" },
  ];

  // Level 3 — Message Builder loaded
  const messageL3Tabs: TabItem[] = [
    {
      id: "manuscript",
      label: "Manuscript",
      icon: ScrollText,
      onClick: () => nav.emitIntent("msg-tab:manuscript"),
    },
    {
      id: "assistant",
      label: "Assistant",
      icon: MessageSquare,
      onClick: () => nav.emitIntent("msg-tab:assistant"),
    },
    {
      id: "outline",
      label: "Outline",
      icon: ListTree,
      onClick: () => nav.emitIntent("msg-tab:outline"),
    },
    {
      id: "preach",
      label: "Preach",
      icon: Presentation,
      onClick: () => nav.emitIntent("msg-tab:preach"),
    },
  ];

  // Determine which tabs to render
  let activeTabs: TabItem[] = level1Tabs;
  let showBack = false;
  let showMoreDropdown = false;
  let crumb = "";

  if (nav.currentLevel === 2 && nav.currentSection) {
    showBack = true;
    if (nav.currentSection === "study") {
      activeTabs = studyL2Tabs;
      crumb = "Study ›";
    } else if (nav.currentSection === "bible") {
      activeTabs = bibleL2Tabs;
      crumb = "Bible ›";
    } else if (nav.currentSection === "message") {
      activeTabs = messageL2Tabs;
      crumb = "Message ›";
    } else if (nav.currentSection === "victory") {
      activeTabs = victoryL2Tabs;
      crumb = "Victory ›";
    }
  } else if (nav.currentLevel === 3 && nav.currentSection) {
    showBack = true;
    if (nav.currentSection === "study") {
      activeTabs = studyL3PrimaryTabs;
      showMoreDropdown = true;
      crumb = "Study › Engine ›";
    } else if (nav.currentSection === "message") {
      activeTabs = messageL3Tabs;
      crumb = "Message › Builder ›";
    }
  }

  // In Walk in Victory the dock's Back leaves the section, so it says so (owner, 2026-12-20).
  // Going up inside the section is the page's own Back, at the top.
  const leaveVictory = nav.currentLevel === 2 && nav.currentSection === "victory";

  // Sizing per level
  const labelSize =
    nav.currentLevel === 1 ? "text-[10px]" : nav.currentLevel === 2 ? "text-[9.5px]" : "text-[9px]";
  const iconSize =
    nav.currentLevel === 1 ? "h-5 w-5" : nav.currentLevel === 2 ? "h-[18px] w-[18px]" : "h-[17px] w-[17px]";

  // Animation classes based on direction
  const slideClass =
    nav.transitionDir === "forward"
      ? "animate-[slideInRight_0.2s_ease-out]"
      : "animate-[slideInLeft_0.2s_ease-out]";

  return (
    <>
      {/* Inject keyframes once */}
      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(20%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideInLeft {
          from { transform: translateX(-20%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>

      <nav
        className="mos-mobile-nav md:hidden fixed bottom-0 inset-x-0 z-40 bg-charcoal-black border-t border-accent/30"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {/* Breadcrumb (Level 2/3 only) */}
        {nav.currentLevel > 1 && (
          <div className="flex items-center justify-center pt-1 pb-0.5">
            <span className="text-[9px] uppercase tracking-wider text-warm-white/40 font-medium">
              {crumb}
            </span>
          </div>
        )}

        <div
          key={animKey}
          className={`flex items-stretch ${nav.currentLevel > 1 ? "h-[60px]" : "h-16"} ${slideClass}`}
        >
          {showBack && (
            <button
              onClick={() => {
                // From a section's own bar, Back goes Home (where the brand bar is);
                // from a third-level bar it steps back to the section's bar.
                const toHome = nav.currentLevel === 2;
                nav.goBack();
                if (toHome) navigate("/dashboard");
              }}
              onMouseDown={handleBackPressStart}
              onMouseUp={() => handleBackPressEnd(false)}
              onMouseLeave={() => handleBackPressEnd(false)}
              onTouchStart={handleBackPressStart}
              onTouchEnd={() => handleBackPressEnd(false)}
              className="flex flex-col items-center justify-center gap-1 px-3 transition-colors active:bg-warm-white/5 border-r border-accent/10"
              aria-label={leaveVictory ? "Leave Walk in Victory" : "Back"}
            >
              {leaveVictory ? <DoorOpen className={`${iconSize} text-warm-white/70`} /> : <ArrowLeft className={`${iconSize} text-warm-white/70`} />}
              <span className={`${labelSize} font-medium text-warm-white/60`}>{leaveVictory ? "Leave" : "Back"}</span>
            </button>
          )}

          {activeTabs.map((tab) => {
            const Icon = tab.icon;
            const active = tab.active;
            return (
              <button
                key={tab.id}
                onClick={tab.onClick}
                className="flex-1 flex flex-col items-center justify-center gap-1 transition-colors active:bg-warm-white/5 relative"
                aria-label={tab.label}
                aria-current={active ? "page" : undefined}
              >
                <Icon
                  className={`${iconSize} ${active ? "text-accent" : "text-warm-white/50"}`}
                />
                <span
                  className={`${labelSize} font-medium ${
                    active ? "text-accent" : "text-warm-white/50"
                  }`}
                >
                  {tab.label}
                </span>
                {nav.currentLevel === 3 ? (
                  <span
                    className={`absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 w-8 rounded-full ${
                      active ? "bg-accent" : "bg-transparent"
                    }`}
                  />
                ) : (
                  <span
                    className={`h-1 w-1 rounded-full ${
                      active ? "bg-accent" : "bg-transparent"
                    }`}
                  />
                )}
              </button>
            );
          })}

          {showMoreDropdown && (
            <button
              onClick={() => setMoreDropdownOpen((v) => !v)}
              className="flex-1 flex flex-col items-center justify-center gap-1 transition-colors active:bg-warm-white/5"
              aria-label="More tabs"
            >
              <ChevronUp
                className={`${iconSize} text-warm-white/60 transition-transform ${
                  moreDropdownOpen ? "rotate-180" : ""
                }`}
              />
              <span className={`${labelSize} font-medium text-warm-white/60`}>More</span>
            </button>
          )}
        </div>

        {/* Level 3 More dropdown */}
        {showMoreDropdown && moreDropdownOpen && (
          <div className="absolute bottom-full right-2 mb-2 w-44 rounded-xl bg-charcoal-black border border-accent/30 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {studyL3MoreItems.map((item) => (
              <button
                key={item.intent}
                onClick={() => {
                  nav.emitIntent(item.intent);
                  setMoreDropdownOpen(false);
                }}
                className="w-full text-left px-3.5 py-2.5 text-[12px] text-warm-white/85 hover:bg-warm-white/5 border-b border-accent/10 last:border-b-0"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </nav>

      {/* The menu risen from the dock */}
      {sheet && (
        <div className="mx md:hidden">
          <button type="button" className="mx-scrim mx-enter" aria-label="Close menu" onClick={() => setSheet(null)} />
          <div className="mx-sheet mx-enter mos-dock-sheet" role="dialog" aria-modal="true" aria-label={DOCK[sheet].name}>
            <span className="mx-grip" />
            <div className="mx-sheet-head">
              {DOCK[sheet].n && <span className="mx-n">{DOCK[sheet].n}</span>}
              <div><p className="mx-label">MinistryOS</p><h3>{DOCK[sheet].name}</h3></div>
              <button type="button" className="mx-x" aria-label="Close" onClick={() => setSheet(null)}><X /></button>
            </div>
            <div className="mx-tools">
              {DOCK[sheet].items.filter((it) => allowed(it.url)).map((it) => (
                <button key={it.title} type="button" className={`mx-tool${it.danger ? " danger" : ""}`} aria-current={it.url && at(it.url) ? "page" : undefined}
                  onClick={() => { setSheet(null); void it.go(); }}>
                  <span className="mx-ic"><it.icon /></span>
                  <div><strong>{it.title}</strong><small>{it.sub}</small></div>
                  <ChevronRight />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

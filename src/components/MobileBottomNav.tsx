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
  Settings,
  LogOut,
  X,
  Shield,
  ChevronRight,
  ArrowLeft,
  MessageSquare,
  History,
  Sparkles,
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
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useMobileNav, type SectionKey } from "@/contexts/MobileNavContext";

interface TabItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
  active?: boolean;
  isBack?: boolean;
}

interface MoreItem {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  path?: string;
  action?: () => void;
  destructive?: boolean;
}

export default function MobileBottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const nav = useMobileNav();

  const [moreOpen, setMoreOpen] = useState(false);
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
    setMoreOpen(false);
    setMoreDropdownOpen(false);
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

  const level1Tabs: TabItem[] = [
    {
      id: "home",
      label: "Home",
      icon: LayoutGrid,
      onClick: () => navigate("/dashboard"),
      active:
        location.pathname === "/" ||
        location.pathname === "/dashboard" ||
        location.pathname === "/journey",
    },
    {
      id: "bible",
      label: "Bible",
      icon: BookOpen,
      onClick: () => {
        nav.enterSection("bible");
        // Always land on the first tab (Read) — ignore last-used tab
        navigate("/bible");
      },
      active: location.pathname.startsWith("/bible"),
    },
    {
      id: "study",
      label: "Study",
      icon: Search,
      onClick: () => {
        nav.enterSection("study");
        // Always go to canonical Study Engine route — ignore stale sessionStorage
        navigate("/study-engine");
      },
      active:
        location.pathname === "/study" ||
        location.pathname.startsWith("/study-engine"),
    },
    {
      id: "message",
      label: "Message",
      icon: Mic,
      onClick: () => {
        nav.enterSection("message");
        // Always go to canonical Message Builder route — never voice-profile/etc.
        navigate("/message-builder");
      },
      active:
        location.pathname.startsWith("/sermons") ||
        location.pathname.startsWith("/message-builder") ||
        location.pathname.startsWith("/messages"),
    },
    {
      id: "more",
      label: "More",
      icon: Menu,
      onClick: () => setMoreOpen(true),
    },
  ];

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
  const bibleL2Tabs: TabItem[] = [
    {
      id: "read",
      label: "Read",
      icon: BookOpen,
      onClick: () => {
        nav.setLastTab("bible", "/bible");
        navigate("/bible");
        nav.emitIntent("bible-read");
      },
      active: location.pathname === "/bible" && !location.search.includes("view="),
    },
    {
      id: "studychat",
      label: "Study Chat",
      icon: MessageSquare,
      onClick: () => nav.emitIntent("open-study-chat"),
    },
    {
      id: "history",
      label: "History",
      icon: History,
      onClick: () => nav.emitIntent("bible-history"),
    },
    {
      id: "notes",
      label: "Notes",
      icon: FileText,
      onClick: () => {
        nav.setLastTab("bible", "/notes");
        navigate("/notes");
      },
      active: location.pathname.startsWith("/notes"),
    },
  ];

  // Level 2 — Message
  const messageL2Tabs: TabItem[] = [
    {
      id: "builder",
      label: "Builder",
      icon: Sparkles,
      onClick: () => {
        nav.setLastTab("message", "/message-builder");
        navigate("/message-builder");
      },
      active:
        (isPathMatch("/sermons", "/message-builder") || isPathMatch("/messages")) &&
        !location.search.includes("view="),
    },
    {
      id: "drafts",
      label: "Drafts",
      icon: ScrollText,
      onClick: () => {
        // Drafts live in Notes & Workspace (Sermon Drafts section)
        nav.setLastTab("message", "/notes");
        navigate("/notes#sermon-drafts");
      },
      active: location.pathname.startsWith("/notes"),
    },
    {
      id: "preach",
      label: "Preach",
      icon: Presentation,
      onClick: () => nav.emitIntent("msg-tab:preach"),
    },
  ];

  // Level 2 — Victory  (intent order: Home · Foundation · Walk · Battles · Resources)
  const victoryL2Tabs: TabItem[] = [
    {
      id: "home",
      label: "Home",
      icon: Home,
      onClick: () => {
        nav.setLastTab("victory", "/victory");
        navigate("/victory");
      },
      active: location.pathname === "/victory",
    },
    {
      id: "foundation",
      label: "Foundation",
      icon: Anchor,
      onClick: () => {
        nav.setLastTab("victory", "/victory/foundation");
        navigate("/victory/foundation");
      },
      active: location.pathname.startsWith("/victory/foundation"),
    },
    {
      id: "walk",
      label: "Walk",
      icon: Footprints,
      onClick: () => {
        nav.setLastTab("victory", "/victory/walk");
        navigate("/victory/walk");
      },
      active: location.pathname.startsWith("/victory/walk"),
    },
    {
      id: "battles",
      label: "Battles",
      icon: Swords,
      onClick: () => {
        nav.setLastTab("victory", "/victory/battles");
        navigate("/victory/battles");
      },
      active: location.pathname.startsWith("/victory/battles"),
    },
    {
      id: "resources",
      label: "Resources",
      icon: BookOpenCheck,
      onClick: () => {
        nav.setLastTab("victory", "/victory/resources");
        navigate("/victory/resources");
      },
      active: location.pathname.startsWith("/victory/resources"),
    },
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

  const moreItems: MoreItem[] = [
    { label: "Knowledge Base", icon: Brain, path: "/knowledge" },
    { label: "Voice Profile", icon: Mic, path: "/voice-profile" },
    { label: "Study Tools", icon: BookMarked, path: "/study-tools" },
    { label: "Notes & Workspace", icon: FileText, path: "/notes" },
    { label: "Settings", icon: Settings, path: "/settings" },
    user
      ? {
          label: "Sign Out",
          icon: LogOut,
          destructive: true,
          action: async () => {
            await signOut();
            navigate("/");
          },
        }
      : { label: "Sign In", icon: LogOut, path: "/auth" },
  ];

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
              onClick={() => nav.goBack()}
              onMouseDown={handleBackPressStart}
              onMouseUp={() => handleBackPressEnd(false)}
              onMouseLeave={() => handleBackPressEnd(false)}
              onTouchStart={handleBackPressStart}
              onTouchEnd={() => handleBackPressEnd(false)}
              className="flex flex-col items-center justify-center gap-1 px-3 transition-colors active:bg-warm-white/5 border-r border-accent/10"
              aria-label="Back"
            >
              <ArrowLeft className={`${iconSize} text-warm-white/70`} />
              <span className={`${labelSize} font-medium text-warm-white/60`}>Back</span>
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

      {/* "More" bottom sheet */}
      {moreOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          <button
            aria-label="Close menu"
            onClick={() => setMoreOpen(false)}
            className="absolute inset-0 bg-black/70 animate-in fade-in duration-200"
          />
          <div
            className="absolute inset-x-0 bottom-0 bg-charcoal-black border-t border-accent/30 rounded-t-2xl animate-in slide-in-from-bottom duration-300"
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          >
            <div className="flex justify-center pt-3 pb-1">
              <div className="h-1.5 w-12 rounded-full bg-warm-white/20" />
            </div>
            <div className="flex items-center justify-between px-5 pb-2">
              <h3 className="text-warm-white text-sm font-semibold tracking-wide">More</h3>
              <button
                onClick={() => setMoreOpen(false)}
                className="text-warm-white/60 hover:text-warm-white p-1"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="px-3 pb-4 max-h-[70vh] overflow-y-auto">
              <button
                onClick={() => {
                  setMoreOpen(false);
                  nav.enterSection("victory");
                  navigate("/victory");
                }}
                className="w-full p-4 mb-2 rounded-xl bg-amber-900/30 border border-amber-600/30 hover:bg-amber-900/40 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-amber-600/20 flex items-center justify-center shrink-0">
                    <Shield className="h-5 w-5 text-amber-500" />
                  </div>
                  <div className="text-left flex-1 min-w-0">
                    <p className="font-semibold text-warm-white">Victory Assistant</p>
                    <p className="text-sm text-warm-white/60 truncate">
                      Your spiritual companion
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-warm-white/50 shrink-0" />
                </div>
              </button>

              {moreItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    onClick={() => {
                      if (item.action) item.action();
                      else if (item.path) navigate(item.path);
                      setMoreOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-colors ${
                      item.destructive
                        ? "text-accent hover:bg-accent/10"
                        : "text-warm-white/85 hover:bg-warm-white/5"
                    }`}
                  >
                    <Icon className="h-5 w-5 opacity-80" />
                    <span className="text-[14px] font-medium">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

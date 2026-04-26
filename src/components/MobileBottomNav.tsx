import { useEffect, useState } from "react";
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
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface NavTab {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
  matches: (pathname: string, search: string) => boolean;
  isMore?: boolean;
}

const tabs: NavTab[] = [
  {
    id: "home",
    label: "Home",
    icon: LayoutGrid,
    path: "/dashboard",
    matches: (p) => p === "/" || p === "/dashboard" || p === "/journey",
  },
  {
    id: "bible",
    label: "Bible",
    icon: BookOpen,
    path: "/bible-reader",
    matches: (p) => p.startsWith("/bible"),
  },
  {
    id: "study",
    label: "Study",
    icon: Search,
    path: "/study",
    matches: (p) =>
      p === "/study" ||
      p.startsWith("/study-engine") ||
      p.startsWith("/study-tools") ||
      p.startsWith("/notes"),
  },
  {
    id: "message",
    label: "Message",
    icon: Mic,
    path: "/message-builder",
    matches: (p) =>
      p.startsWith("/sermons") || p.startsWith("/message-builder"),
  },
  {
    id: "more",
    label: "More",
    icon: Menu,
    path: "",
    matches: () => false,
    isMore: true,
  },
];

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
  const [moreOpen, setMoreOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // Close "More" sheet on route change
  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname, location.search]);

  // Detect on-screen keyboard via visualViewport
  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;
    const vv = window.visualViewport;
    const onResize = () => {
      const open = vv.height < window.innerHeight * 0.75;
      setKeyboardOpen(open);
    };
    vv.addEventListener("resize", onResize);
    onResize();
    return () => vv.removeEventListener("resize", onResize);
  }, []);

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

  if (keyboardOpen) return null;

  const handleTabClick = (tab: NavTab) => {
    if (tab.isMore) {
      setMoreOpen(true);
      return;
    }
    navigate(tab.path);
  };

  return (
    <>
      {/* Bottom nav bar — mobile only */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-charcoal-black border-t border-accent/30"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex items-stretch h-16">
          {tabs.map((tab) => {
            const active = tab.matches(location.pathname, location.search);
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabClick(tab)}
                className="flex-1 flex flex-col items-center justify-center gap-1 transition-colors active:bg-warm-white/5"
                aria-label={tab.label}
              >
                <Icon
                  className={`h-5 w-5 ${
                    active ? "text-accent" : "text-warm-white/50"
                  }`}
                />
                <span
                  className={`text-[10px] font-medium ${
                    active ? "text-accent" : "text-warm-white/50"
                  }`}
                >
                  {tab.label}
                </span>
                <span
                  className={`h-1 w-1 rounded-full ${
                    active ? "bg-accent" : "bg-transparent"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </nav>

      {/* "More" bottom sheet */}
      {moreOpen && (
        <div className="md:hidden fixed inset-0 z-50">
          {/* Overlay */}
          <button
            aria-label="Close menu"
            onClick={() => setMoreOpen(false)}
            className="absolute inset-0 bg-black/70 animate-in fade-in duration-200"
          />
          {/* Sheet */}
          <div
            className="absolute inset-x-0 bottom-0 bg-charcoal-black border-t border-accent/30 rounded-t-2xl animate-in slide-in-from-bottom duration-300"
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="h-1.5 w-12 rounded-full bg-warm-white/20" />
            </div>
            <div className="flex items-center justify-between px-5 pb-2">
              <h3 className="text-warm-white text-sm font-semibold tracking-wide">
                More
              </h3>
              <button
                onClick={() => setMoreOpen(false)}
                className="text-warm-white/60 hover:text-warm-white p-1"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="px-3 pb-4 max-h-[70vh] overflow-y-auto">
              {/* Featured: Victory Assistant */}
              <button
                onClick={() => { navigate("/victory"); setMoreOpen(false); }}
                className="w-full p-4 mb-2 rounded-xl bg-amber-900/30 border border-amber-600/30 hover:bg-amber-900/40 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-amber-600/20 flex items-center justify-center shrink-0">
                    <Shield className="h-5 w-5 text-amber-500" />
                  </div>
                  <div className="text-left flex-1 min-w-0">
                    <p className="font-semibold text-warm-white">Victory Assistant</p>
                    <p className="text-sm text-warm-white/60 truncate">Your spiritual companion</p>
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
                      if (item.action) {
                        item.action();
                      } else if (item.path) {
                        navigate(item.path);
                      }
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

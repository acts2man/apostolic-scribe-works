import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { LOCK_CHOICES, lockMinutes, lockVictory, setLockMinutes, type LockMinutes } from "@/lib/victoryLock";
import { LEAVE_TO, victoryUp } from "@/lib/victoryNav";
import { useNavigationHistory } from "@/contexts/NavigationHistoryContext";
import { ArrowLeft, BookMarked, ChevronRight, Compass, Landmark, Lock, DoorOpen, MessageSquare, MoreHorizontal } from "lucide-react";
import { useMobileNav } from "@/contexts/MobileNavContext";
import { Sheet } from "./Sheet";
import "@/styles/app/victory.css";
import "@/styles/app/walk.css";
import { Hint } from "@/components/ui/hint";
import { HINTS } from "@/lib/hints";
import { GoalBar } from "@/components/victory/daily/common";

/** The section's four places (redesign, 2026-12-18). Michael opens over whatever page you are on. */
export const VIC_VIEWS = [
  { to: "/victory", label: "Today", hint: HINTS.vicToday },
  { to: "/victory/wall", label: "My Wall", hint: HINTS.vicWall },
  { to: "/victory/progress", label: "Progress", hint: HINTS.vicProgress },
];

/**
 * Opens Michael wherever he lives on this screen (the companion layout listens for this).
 * With text, his box is filled; the event is sent again a moment later because the chat
 * mounts only once the panel opens, and a box filled before then would be lost.
 */
export const askMichael = (text?: string) => {
  const send = () => window.dispatchEvent(new CustomEvent("victory:ask-michael", { detail: text ? { text } : {} }));
  send();
  if (text) window.setTimeout(send, 350);
};

/** Opens the section's "More" sheet from anywhere inside it. */
export const openMore = () => window.dispatchEvent(new CustomEvent("victory:more"));

export default function VicShell() {
  const loc = useLocation();
  const nav = useMobileNav();
  const [more, setMore] = useState(false);
  const up = victoryUp(loc.pathname);
  const { goBack } = useNavigationHistory();

  useEffect(() => { setMore(false); }, [loc.pathname]);
  useEffect(() => {
    const open = () => setMore(true);
    window.addEventListener("victory:more", open);
    return () => window.removeEventListener("victory:more", open);
  }, []);
  // The phone dock's Victory bar hands its Michael and More tabs to the page as intents.
  useEffect(() => {
    if (nav.intent === "victory-michael") { askMichael(); nav.clearIntent(); }
    else if (nav.intent === "victory-more") { setMore(true); nav.clearIntent(); }
  }, [nav.intent, nav]);

  const tab = (v: (typeof VIC_VIEWS)[number]) => (
    <Hint key={v.to} {...v.hint} side="bottom">
      {/* Tabs replace the page rather than stack on it, so Back goes up, not sideways. */}
      <NavLink to={v.to} end={v.to === "/victory"} replace>{v.label}</NavLink>
    </Hint>
  );
  const michael = (
    <Hint {...HINTS.vicMichael} side="bottom">
      <button type="button" onClick={() => askMichael()}>Michael</button>
    </Hint>
  );

  return (
    <div className="mx vic-app wv-frame" data-time="night">
      <header className="wv wv-top">
        <div className="wv-top-in">
          <div className="wv-brand">
            {/* Back goes up inside Victory, never further than Today; there it says Leave. */}
            {up
              ? <button type="button" className="wv-up" onClick={goBack} aria-label={`Back to ${up.label}`}><ArrowLeft /><span>{up.label}</span></button>
              : <Link className="wv-up" to={LEAVE_TO} aria-label="Leave Walk in Victory"><DoorOpen /><span>Leave</span></Link>}
            <b>Walk in Victory</b>
          </div>
          <nav className="wv-tabs" aria-label="Walk in Victory">
            {tab(VIC_VIEWS[0])}{tab(VIC_VIEWS[1])}{michael}{tab(VIC_VIEWS[2])}
            <button type="button" onClick={() => setMore(true)} aria-label="More"><MoreHorizontal size={18} /></button>
          </nav>
        </div>
      </header>
      <GoalBar />
      <main className="vic-canvas wv-canvas">
        <Outlet />
      </main>

      {more && (
        <Sheet label="More" eyebrow="Walk in Victory" title="More" onClose={() => setMore(false)}>
          <div className="wv wv-sheet-body" style={{ gap: 8 }}>
            <MoreRow to="/victory/getting-started" icon={<Compass />} title="Getting started" sub="How it works, in plain words" />
            <MoreRow to="/victory/foundation" icon={<Landmark />} title="Your knowledge base: What Michael knows" sub="Who he understands you to be, and everything you have given him" />
            <MoreRow to="/victory/armory" icon={<BookMarked />} title="Field manuals" sub="What is written, for each thing that comes at your gates" />
            <button type="button" className="wv-nav-row" onClick={() => { setMore(false); askMichael(); }}>
              <span className="wv-ic"><MessageSquare /></span><span className="wv-grow"><b>Talk with Michael</b><small>Private. He can see your check-ins and notes.</small></span><ChevronRight />
            </button>
            <LockChoice />
            <MoreRow to={LEAVE_TO} icon={<DoorOpen />} title="Leave Walk in Victory" sub="Back to Study, Preach and the rest of the app" />
          </div>
        </Sheet>
      )}
    </div>
  );
}

function MoreRow({ to, icon, title, sub }: { to: string; icon: React.ReactNode; title: string; sub: string }) {
  return (
    <Link to={to} className="wv-nav-row">
      <span className="wv-ic">{icon}</span>
      <span className="wv-grow"><b>{title}</b><small>{sub}</small></span>
      <ChevronRight />
    </Link>
  );
}

/**
 * How long Victory stays open with no use (owner's choice, 2026-12-20): the member
 * picks 1, 5, 15 or 30 minutes; it also locks whenever the app is closed.
 */
function LockChoice() {
  const { user } = useAuth();
  const uid = user?.id ?? null;
  const [mins, setMins] = useState<LockMinutes>(() => lockMinutes(uid));
  const pick = (m: LockMinutes) => { if (!uid) return; setLockMinutes(uid, m); setMins(m); };
  return (
    <div className="wv-card soft wv-lockchoice">
      <b style={{ fontSize: 15 }}>Lock Victory after</b>
      <p className="wv-small" style={{ margin: 0 }}>It stays open while you use the rest of the app, and locks after this long without you in it, or whenever the app is closed.</p>
      <div className="wv-seg" role="group" aria-label="Lock Victory after">
        {LOCK_CHOICES.map((m) => (
          <button key={m} type="button" aria-pressed={mins === m} onClick={() => pick(m)}>{m} min</button>
        ))}
      </div>
      <button type="button" className="wv-link" style={{ alignSelf: "flex-start" }} onClick={() => { lockVictory(); window.location.assign(LEAVE_TO); }}>
        <Lock size={14} /> Lock now
      </button>
    </div>
  );
}

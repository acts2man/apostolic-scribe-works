import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { ArrowLeft, ChevronRight, Compass, Footprints, Landmark, MoreHorizontal, Undo2, Users, TrendingUp } from "lucide-react";
import { useMobileNav } from "@/contexts/MobileNavContext";
import { useVictoryAssembly } from "@/hooks/useVictoryWatch";
import { daysBetween, isNight, monthOf, watchDay, addDays } from "@/lib/victoryWall";
import { Sheet } from "./Sheet";
import { useNow } from "./useWall";
import "@/styles/app/victory.css";
import { Hint } from "@/components/ui/hint";
import { HINTS } from "@/lib/hints";

/** The section's own header: the design's top nav, now the page header inside the app frame. */
export const VIC_VIEWS = [
  { to: "/victory", label: "Today", hint: HINTS.vicToday },
  { to: "/victory/wall", label: "The Wall", hint: HINTS.vicWall },
  { to: "/victory/armory", label: "Armory", hint: HINTS.vicArmory },
  { to: "/victory/ride", label: "Night Ride", hint: HINTS.vicRide },
  { to: "/victory/foundation", label: "Foundation", hint: HINTS.vicFoundation },
  { to: "/victory/assembly", label: "Assembly", hint: HINTS.vicAssembly },
];

/** Opens Michael wherever he lives on this screen (the companion layout listens for this). */
export const askMichael = (text?: string) =>
  window.dispatchEvent(new CustomEvent("victory:ask-michael", { detail: text ? { text } : {} }));

/** Opens the section's "More of the city" sheet from anywhere inside it. */
export const openMore = () => window.dispatchEvent(new CustomEvent("victory:more"));

export default function VicShell() {
  const now = useNow();
  const loc = useLocation();
  const nav = useMobileNav();
  const [more, setMore] = useState(false);
  const today = watchDay(now);
  const month = monthOf(today);
  const { assembly } = useVictoryAssembly(month);
  // The assembly is due in the last week of the month until it is closed.
  const monthEnd = addDays(monthOf(addDays(month, 32)), -1);
  const assemblyDue = !assembly?.closed_at && daysBetween(today, monthEnd) <= 6;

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

  const tabs = VIC_VIEWS.map((v) => (
    <Hint key={v.to} {...v.hint} side="bottom">
      <NavLink to={v.to} end>
        {v.label}{v.to === "/victory/assembly" && assemblyDue && <span className="vic-dot" aria-label="due" />}
      </NavLink>
    </Hint>
  ));

  return (
    <div className="mx vic-app" data-time={isNight(now) && loc.pathname !== "/victory/walk" ? "night" : "day"}>
      <header className="vic-top">
        <div className="vic-top-in">
          <div className="vic-brand">
            <Link className="vic-mosback" to="/dashboard" aria-label="Back to MinistryOS"><ArrowLeft /></Link>
            <b>Walk in Victory</b><i>the wall</i>
          </div>
          <nav className="vic-nav mos-wall-nav" aria-label="Victory">{tabs}</nav>
        </div>
      </header>
      {/* Below 960px the design moves these to its bottom tab bar; until the app's dock
          carries Victory's own tabs, they sit here under the header. */}
      <nav className="mos-wall-strip" aria-label="Victory sections">
        {tabs}
        <button type="button" onClick={() => setMore(true)}><MoreHorizontal /> More</button>
      </nav>
      <main className="vic-canvas">
        <Outlet />
      </main>

      {more && (
        <Sheet label="More" eyebrow="Walk in Victory" title="More of the city" onClose={() => setMore(false)}>
          <div className="vic-more">
            <MoreRow to="/victory/ride" icon={<TrendingUp />} title="The night ride" sub="Weekly · where the wall is breaking" />
            <MoreRow to="/victory/foundation" icon={<Landmark />} title="The foundation" sub="What Michael knows about you" />
            <MoreRow to="/victory/assembly" icon={<Users />} title="The assembly" sub={assembly?.closed_at ? "Monthly · closed for this month" : "Monthly · ministry and submission"} />
            <MoreRow to="/victory/walk" icon={<Footprints />} title="My Walk" sub="The five areas: prayer, the Word, ministry, submission" />
            <MoreRow to="/victory/getting-started" icon={<Compass />} title="Getting started" sub="How the wall works, in plain words" />
            <MoreRow to="/dashboard" icon={<Undo2 />} title="Back to MinistryOS" sub="Study, Preach and the rest of the app" />
          </div>
        </Sheet>
      )}
    </div>
  );
}

function MoreRow({ to, icon, title, sub }: { to: string; icon: React.ReactNode; title: string; sub: string }) {
  return (
    <Link to={to} className="vic-mini mos-wall-link" style={{ margin: 0 }}>
      <span className="vic-ic">{icon}</span>
      <div><strong>{title}</strong><small>{sub}</small></div>
      <ChevronRight />
    </Link>
  );
}

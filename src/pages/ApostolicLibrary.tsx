import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Clock, Search } from "lucide-react";
import { MESSAGE_GUIDE_SECTIONS } from "@/lib/messageBuilderGuideContent";
import { GUIDE_SECTIONS } from "@/lib/victoryGuideContent";
import "@/styles/app/resources.css";
import { areaOf, useAccess } from "@/hooks/useAccess";

/**
 * The Resource Library.
 *
 * Two kinds of entry. "Ready" ones open something that exists in the app
 * today. Everything else is marked Coming soon and has no button, so nothing
 * here invites a tap that leads nowhere. When a resource is finished, give it
 * a `to` and it moves to the Ready shelf on its own.
 *
 * There is no "Saved" filter: nothing here can be saved yet, so the design's
 * bookmark is left out rather than drawn as a control that does nothing.
 */
type Resource = { id: string; title: string; type: string; category: string; description: string; to?: string; form?: string };

const categories = ["All", "Bible Study", "New Believers", "Prayer", "Holiness", "Leadership", "Preaching"];

const NUMBER = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
const steps = (n: number) => `${NUMBER[n] ?? n} ${n === 1 ? "step" : "steps"}`;

const resources: Resource[] = [
  { id: "guide-message", title: "Message Builder — Getting Started", type: "Guide", category: "Preaching", to: "/sermons/getting-started",
    // Not "with pictures": the guide's screenshots do not load on the live site yet (see GuidePage).
    form: steps(MESSAGE_GUIDE_SECTIONS.length),
    description: "How a message comes together here, from the burden on your heart to the pulpit." },
  { id: "guide-victory", title: "Walk in Victory — Getting Started", type: "Guide", category: "Prayer", to: "/victory/getting-started",
    form: steps(GUIDE_SECTIONS.length),
    description: "What the Victory space is for, and what to do in your first week." },
  { id: "plans", title: "Bible reading plans", type: "Reading plan", category: "Bible Study",
    description: "Printable plans for reading through scripture, with a short note on what to watch for along the way." },
  { id: "home-study", title: "Home Bible study lessons", type: "Lesson series", category: "Bible Study",
    description: "Lessons for taking a friend through the story of scripture, with a copy for the teacher and one for the student." },
  { id: "new-believers", title: "New believer class materials", type: "Class series", category: "New Believers",
    description: "Sessions and handouts for someone new to the faith: how to pray, how to read the Bible, and where they belong." },
  { id: "holiness", title: "Holiness study guides", type: "Study guide", category: "Holiness",
    description: "Holiness as a likeness you grow into: the heart first, then the life that shows it." },
  { id: "prayer", title: "Prayer meeting outlines", type: "Outline pack", category: "Prayer",
    description: "A scripture and a focus for each night, for a church or a small group that wants to pray together." },
  { id: "leadership", title: "Leadership handbooks", type: "Handbook", category: "Leadership",
    description: "Practical help for caring for people, week by week: who calls, what to teach, and what to watch for." },
  { id: "calendar", title: "Preaching planners", type: "Planner", category: "Preaching",
    description: "A calendar for planning the year: seasons, series and the Sundays that need their own word." },
];

/** What sits inside a card, ready or not. */
function CardBody({ r }: { r: Resource }) {
  return (
    <>
      <span className="mx-nmeta">{r.type}<em>{r.category}</em></span>
      <span className="mx-tt mos-pages-tt">{r.title}</span>
      {r.form && <span className="mx-by">Ministry OS · {r.form}</span>}
      <span className="mx-kchips">
        {r.to
          ? <span className="mx-kc mx-on"><Check strokeWidth={3} /> Ready now</span>
          : <span className="mx-kc mx-wait"><Clock /> Coming soon</span>}
      </span>
      <span className="mx-ex">{r.description}</span>
    </>
  );
}

export default function ApostolicLibrary() {
  // A guide to a tool the member's plan does not include is left off the shelf.
  const access = useAccess();
  const shelf = resources.filter((r) => { const a = r.to ? areaOf(r.to) : null; return !a || access[a]; });
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const q = searchQuery.trim().toLowerCase();
  const filtered = shelf.filter((r) =>
    (activeCategory === "All" || r.category === activeCategory) &&
    (!q || r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q) || r.type.toLowerCase().includes(q)));
  const ready = filtered.filter((r) => r.to);
  const soon = filtered.filter((r) => !r.to);

  // The ledger counts the whole shelf, not what the search has narrowed it to.
  const total = shelf.length;
  const readyCount = shelf.filter((r) => r.to).length;

  return (
    <div className="mx mx-main">
      <div className="mx-ecol mx-enter mos-pages-res">
        <div>
          <p className="mx-eyebrow">Your collection</p>
          <h1 className="mx-v">Resource Library</h1>
          <p className="mx-lede">Studies, handbooks and handouts rooted in Biblical truth, for the pulpit, the classroom and the kitchen table.</p>
          <div className="mx-sledger">
            <div className="mx-fs">
              <div className="mx-f"><strong>{total}</strong><span>on the shelf</span></div>
              <div className="mx-f"><strong>{readyCount}</strong><span>ready now</span></div>
              <div className="mx-f"><strong>{total - readyCount}</strong><span>coming soon</span></div>
            </div>
            <div className="mx-bar" aria-hidden="true"><i style={{ width: `${Math.round((readyCount / total) * 100)}%` }} /></div>
          </div>
        </div>

        <div>
          <div className="mx-nfind">
            <Search />
            <input
              className="mx-field"
              type="text"
              placeholder="Search resources…"
              aria-label="Search resources"
              autoComplete="off"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="mx-nfilter" role="group" aria-label="Category">
            {categories.map((c) => (
              <button key={c} type="button" className="mx-chip" onClick={() => setActiveCategory(c)} aria-pressed={activeCategory === c}>{c}</button>
            ))}
          </div>
        </div>

        <div>
          {filtered.length === 0 && (
            <div className="mx-nempty">
              <div className="mx-em"><Search /></div>
              <h3>Nothing on the shelf under that</h3>
              <p>Try a different word or category.</p>
              <div className="mx-row">
                <button type="button" className="mx-btn mx-ghost" onClick={() => { setSearchQuery(""); setActiveCategory("All"); }}>Show the whole shelf</button>
              </div>
            </div>
          )}

          {ready.length > 0 && (
            <>
              <h2 className="mx-label mx-shelf-h">Ready now</h2>
              <div className="mx-sgrid">
                {ready.map((r) => (
                  <div key={r.id} className="mx-krow">
                    <Link to={r.to!} className="mx-open"><CardBody r={r} /></Link>
                    <div className="mx-acts">
                      <Link to={r.to!} className="mx-btn mx-sm" aria-label={`Open ${r.title}`}>Open</Link>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {soon.length > 0 && (
            <>
              <h2 className="mx-label mx-shelf-h">Coming soon</h2>
              <div className="mx-sgrid mx-igrid">
                {soon.map((r) => (
                  <div key={r.id} className="mx-krow mx-soon">
                    <div className="mx-open"><CardBody r={r} /></div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

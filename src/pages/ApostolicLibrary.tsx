import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Clock, Library } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * The Resource Library.
 *
 * Two kinds of entry. "Ready" ones open something that exists in the app
 * today. Everything else is marked Coming soon and has no button, so nothing
 * here invites a tap that leads nowhere. When a resource is finished, give it
 * a `to` and it moves to the Ready shelf on its own.
 */
type Resource = { id: string; title: string; type: string; category: string; description: string; to?: string };

const categories = ["All", "Bible Study", "New Believers", "Prayer", "Holiness", "Leadership", "Preaching"];

const resources: Resource[] = [
  { id: "guide-message", title: "Message Builder — Getting Started", type: "Guide", category: "Preaching", to: "/sermons/getting-started",
    description: "How a message comes together here, from the burden on your heart to the pulpit." },
  { id: "guide-victory", title: "Walk in Victory — Getting Started", type: "Guide", category: "Prayer", to: "/victory/getting-started",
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

export default function ApostolicLibrary() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const q = searchQuery.trim().toLowerCase();
  const filtered = resources.filter((r) =>
    (activeCategory === "All" || r.category === activeCategory) &&
    (!q || r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q) || r.type.toLowerCase().includes(q)));
  const ready = filtered.filter((r) => r.to);
  const soon = filtered.filter((r) => !r.to);

  return (
    <div className="mos-collection mos-resource-library max-w-[1200px] mx-auto space-y-8">
      <div className="mos-page-heading"><div>
        <p className="mos-eyebrow">Your collection</p>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground flex items-center gap-3">
          <Library className="h-7 w-7 text-accent" /> Resource Library
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">Studies, handbooks and handouts rooted in Biblical truth, for the pulpit, the classroom and the kitchen table.</p>
      </div></div>

      <div className="flex flex-col sm:flex-row gap-3">
        <Input
          placeholder="Search resources..."
          aria-label="Search resources"
          className="max-w-sm h-11 bg-white border-accent/15"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setActiveCategory(c)}
              aria-pressed={activeCategory === c}
              className={cn(
                "px-4 py-2 rounded-full text-xs font-medium border transition-all duration-200",
                activeCategory === c
                  ? "bg-charcoal-black text-warm-white border-charcoal-black shadow-[0_4px_12px_hsl(var(--charcoal-black)/0.2)]"
                  : "border-accent/20 text-charcoal-black/60 hover:border-accent/40 hover:text-charcoal-black"
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="rounded-xl border border-accent/15 bg-white p-10 text-center">
          <p className="font-display text-lg font-semibold text-foreground">Nothing matches that.</p>
          <p className="text-sm text-muted-foreground mt-1">Try a different word or category.</p>
        </div>
      )}

      {ready.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.14em] text-accent/80">Ready now</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {ready.map((r) => (
              <Link key={r.id} to={r.to!}
                className="mos-resource-card group relative overflow-hidden rounded-xl border p-7 bg-charcoal-black border-accent/28 text-warm-white transition-all duration-300 hover:-translate-y-0.5"
                style={{ boxShadow: "0 22px 52px -30px hsl(var(--gold) / 0.4), inset 0 1px 0 hsl(var(--warm-white) / 0.04)" }}>
                <div className="flex items-start justify-between mb-3">
                  <span className="text-[10px] px-2 py-0.5 rounded-full border border-accent/20 text-accent/70">{r.type}</span>
                  <span className="text-[10px] text-warm-white/35">{r.category}</span>
                </div>
                <h3 className="font-display text-base font-semibold mb-2">{r.title}</h3>
                <p className="text-sm leading-relaxed mb-4 text-warm-white/55">{r.description}</p>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">Open <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {soon.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.14em] text-accent/80">Coming soon</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {soon.map((r) => (
              <div key={r.id} className="rounded-xl border border-accent/15 bg-white p-7">
                <div className="flex items-start justify-between mb-3">
                  <span className="text-[10px] px-2 py-0.5 rounded-full border border-charcoal-black/15 text-charcoal-black/60">{r.type}</span>
                  <span className="text-[10px] text-charcoal-black/40">{r.category}</span>
                </div>
                <h3 className="font-display text-base font-semibold mb-2 text-charcoal-black">{r.title}</h3>
                <p className="text-sm leading-relaxed mb-4 text-charcoal-black/65">{r.description}</p>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-accent"><Clock className="h-3.5 w-3.5" /> Coming soon</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

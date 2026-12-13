import { useState } from "react";
import { ArrowRight, BookOpen, Bookmark, ChevronDown, Search } from "lucide-react";
import { toast } from "sonner";
import { topicCategories } from "@/data/mockData";
import { enhancedTopics, type EnhancedTopic } from "@/data/apostolicDoctrine";
import { useAuth } from "@/contexts/AuthContext";
import { BuildSheet, type Handoff } from "@/components/resources/BuildSheet";
import { useDeviceSet } from "@/components/resources/useDeviceSet";
import "@/styles/app/resources.css";

/** An idea as plain text, for the clipboard. */
const topicText = (t: EnhancedTopic) =>
  `${t.topic}\n\n${t.doctrinalDirection}\n\nKey scriptures: ${t.keyScriptures.join("; ")}\n\nPreaching angles:\n${t.preachingAngles.map((a) => `- ${a}`).join("\n")}\n\nSuggested titles:\n${t.suggestedTitles.map((x, i) => `${i + 1}. ${x}`).join("\n")}`;

/**
 * What goes to the Message Builder: the idea, or the idea under one of its
 * suggested titles. The builder puts the name in front of the burden itself, so
 * the burden does not repeat it.
 */
const handoffFor = (t: EnhancedTopic, title?: string): Handoff => ({
  name: title || t.topic,
  burden: title ? `${t.topic}. ${t.doctrinalDirection}` : t.doctrinalDirection,
  scripture: t.keyScriptures[0],
});

/** One idea is set out in front each week; it moves on by itself, so "this week" stays true. */
const weekNumber = () => Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000));

export default function TopicsIdeas() {
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [openId, setOpenId] = useState<string | null>(null);
  const [savedOnly, setSavedOnly] = useState(false);
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  // Saved ideas are kept in this browser only (see useDeviceSet) — the wording on the page says so.
  const { ids: saved, toggle } = useDeviceSet(`mos:saved-topics:${user?.id ?? "guest"}`);

  const count = (c: string) => (c === "All" ? enhancedTopics.length : enhancedTopics.filter((t) => t.category === c).length);

  const q = query.trim().toLowerCase();
  const plain = !q && category === "All" && !savedOnly;
  let rows = enhancedTopics.filter((t) =>
    (category === "All" || t.category === category) &&
    (!savedOnly || saved.has(t.id)) &&
    (!q || [t.topic, t.doctrinalDirection, t.category, t.keyScriptures.join(" "), t.suggestedTitles.join(" "), t.preachingAngles.join(" ")].some((v) => v.toLowerCase().includes(q))));
  const featured = plain && rows.length > 1 ? rows[weekNumber() % rows.length] : null;
  if (featured) rows = rows.filter((t) => t !== featured);

  const clear = () => { setQuery(""); setCategory("All"); setSavedOnly(false); };
  const toggleSaved = (t: EnhancedTopic) => {
    const on = toggle(t.id);
    toast(on ? "Idea saved on this device. Find it under Saved." : "Removed from your saved ideas.");
  };
  const copy = async (t: EnhancedTopic) => {
    try {
      await navigator.clipboard.writeText(topicText(t));
      toast.success(`Copied “${t.topic}” — direction, scriptures, angles and titles.`);
    } catch {
      toast.error("Could not copy that. Your browser did not allow it.");
    }
  };
  const saveButton = (t: EnhancedTopic) => (
    <button type="button" className="mx-ib44" onClick={() => toggleSaved(t)} aria-pressed={saved.has(t.id)}
      aria-label={saved.has(t.id) ? `Remove “${t.topic}” from the ideas saved on this device` : `Save “${t.topic}” on this device`}>
      <Bookmark />
    </button>
  );

  return (
    <div className="mx mx-main">
      <div className="mx-ecol mx-enter mos-pages-res mos-pages-topics">
        <div>
          <p className="mx-eyebrow">A starting point for your message</p>
          <h1 className="mx-v">Topics &amp; Ideas</h1>
          <p className="mx-lede">Explore sermon themes with a clear direction, key scriptures, and preaching angles. Pick one up and take it straight into the Message Builder.</p>
        </div>

        <div>
          <div className="mx-nfind">
            <Search />
            <input className="mx-field" type="text" value={query} onChange={(e) => { setQuery(e.target.value); setOpenId(null); }}
              placeholder="Search by theme, scripture, or title…" autoComplete="off" aria-label="Search ideas" />
          </div>
          <div className="mx-nfilter" role="group" aria-label="Category">
            {["All", ...topicCategories].map((c) => (
              <button key={c} type="button" className="mx-chip" aria-pressed={category === c} onClick={() => { setCategory(c); setOpenId(null); }}>{c} <b>{count(c)}</b></button>
            ))}
            <button type="button" className="mx-chip" aria-pressed={savedOnly} onClick={() => { setSavedOnly(!savedOnly); setOpenId(null); }}><Bookmark /> Saved on this device <b>{saved.size}</b></button>
          </div>
        </div>

        <div>
          {rows.length === 0 && !featured ? (
            <div className="mx-nempty">
              <div className="mx-em">{savedOnly ? <Bookmark /> : <Search />}</div>
              <h3>{savedOnly && saved.size === 0 ? "No ideas saved yet" : "No idea matches that"}</h3>
              <p>{savedOnly ? "Tap the bookmark on an idea to keep it here. Saved ideas are kept on this device only." : "Try a different word or category."}</p>
              <div className="mx-row"><button type="button" className="mx-btn mx-ghost" onClick={clear}>Show every idea</button></div>
            </div>
          ) : (
            <>
              {featured && (
                <>
                  <div className="mx-nfeat">
                    <button type="button" className="mx-open" onClick={() => setHandoff(handoffFor(featured))}>
                      <span className="mx-lb">An idea to pick up this week · {featured.category}</span>
                      <span className="mx-tt">{featured.topic}</span>
                      <span className="mx-ex">{featured.doctrinalDirection}</span>
                      <span className="mx-ft">
                        <span className="mx-nmeta"><BookOpen /><em>{featured.keyScriptures[0]}</em></span>
                        <span className="mx-go">Build this message <ArrowRight /></span>
                      </span>
                    </button>
                    {saveButton(featured)}
                  </div>
                  <h2 className="mx-label mx-shelf-h">Every idea</h2>
                </>
              )}
              <div className="mx-sgrid">
                {rows.map((t) => {
                  const open = openId === t.id;
                  return (
                    <div key={t.id} className="mx-tcard" data-open={open}>
                      <button type="button" className="mx-open" aria-expanded={open} aria-controls={`topic-${t.id}`} onClick={() => setOpenId(open ? null : t.id)}>
                        <span className="mx-nmeta">{t.category}</span>
                        <span className="mx-tt">{t.topic}</span>
                        <span className="mx-ex">{t.doctrinalDirection}</span>
                        <ChevronDown />
                      </button>
                      {open && (
                        <div className="mx-tin" id={`topic-${t.id}`}>
                          <p className="mx-f-label">Key scriptures</p>
                          <div className="mx-chips">{t.keyScriptures.map((r) => <span key={r} className="mx-chip mx-sm">{r}</span>)}</div>
                          <p className="mx-f-label">Preaching angles</p>
                          <ul className="mx-rlist">{t.preachingAngles.map((a) => <li key={a}><ArrowRight /><span>{a}</span></li>)}</ul>
                          <p className="mx-f-label">Suggested titles · tap one to build with it</p>
                          <div className="mx-ttitles">
                            {t.suggestedTitles.map((x, i) => (
                              <button key={x} type="button" className="mx-ttl-b" onClick={() => setHandoff(handoffFor(t, x))}><i>{i + 1}</i>{x}<ArrowRight /></button>
                            ))}
                          </div>
                          <div className="mx-tacts">
                            <button type="button" className="mx-btn" onClick={() => setHandoff(handoffFor(t))}>Build this message <ArrowRight /></button>
                            <button type="button" className="mx-btn mx-ghost" onClick={() => copy(t)}>Copy</button>
                            <span className="mx-sp" />
                            {saveButton(t)}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      <BuildSheet handoff={handoff} eyebrow="Build this message" onClose={() => setHandoff(null)} />
    </div>
  );
}

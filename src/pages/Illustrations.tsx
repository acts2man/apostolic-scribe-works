import { useState } from "react";
import { ArrowRight, BookOpen, Copy, Heart, Search } from "lucide-react";
import { toast } from "sonner";
import { illustrations, type Illustration } from "@/data/mockData";
import { useAuth } from "@/contexts/AuthContext";
import { Sheet } from "@/components/resources/Sheet";
import { BuildSheet, type Handoff } from "@/components/resources/BuildSheet";
import { useDeviceSet } from "@/components/resources/useDeviceSet";
import "@/styles/app/resources.css";

const categories = ["All", ...new Set(illustrations.map((x) => x.category))];

/** An illustration as plain text, for the clipboard. */
const illusText = (x: Illustration) => `${x.title}\n\n${x.text}\n\nThe point: ${x.point}\n\n“${x.quote}” — ${x.reference} (KJV)`;

/** What goes to the Message Builder: the picture itself, the point it carries and its scripture. */
const handoffFor = (x: Illustration): Handoff => ({
  name: x.title,
  burden: `Build a message around this picture. ${x.text} The point: ${x.point}`,
  scripture: x.reference,
});

/** One illustration is set out in front each week; it moves on by itself, so "this week" stays true. */
const weekNumber = () => Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000));

export default function Illustrations() {
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [favOnly, setFavOnly] = useState(false);
  const [viewId, setViewId] = useState<string | null>(null);
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  // Favourites are kept in this browser only (see useDeviceSet) — the wording on the page says so.
  const { ids: favourites, toggle } = useDeviceSet(`mos:favourite-illustrations:${user?.id ?? "guest"}`);

  const count = (c: string) => (c === "All" ? illustrations.length : illustrations.filter((x) => x.category === c).length);

  const q = query.trim().toLowerCase();
  const plain = !q && category === "All" && !favOnly;
  let rows = illustrations.filter((x) =>
    (category === "All" || x.category === category) &&
    (!favOnly || favourites.has(x.id)) &&
    (!q || [x.title, x.category, x.emotion, x.text, x.point, x.reference].some((v) => v.toLowerCase().includes(q))));
  const featured = plain && rows.length > 1 ? rows[weekNumber() % rows.length] : null;
  if (featured) rows = rows.filter((x) => x !== featured);
  const viewing = illustrations.find((x) => x.id === viewId) ?? null;

  const clear = () => { setQuery(""); setCategory("All"); setFavOnly(false); };
  const copy = async (x: Illustration) => {
    try {
      await navigator.clipboard.writeText(illusText(x));
      toast.success(`Copied “${x.title}”, with its point and scripture.`);
    } catch {
      toast.error("Could not copy that. Your browser did not allow it.");
    }
  };
  const use = (x: Illustration) => { setViewId(null); setHandoff(handoffFor(x)); };
  const heart = (x: Illustration) => (
    <button type="button" className="mx-ib44" onClick={() => toggle(x.id)} aria-pressed={favourites.has(x.id)}
      aria-label={favourites.has(x.id) ? `Remove “${x.title}” from the favourites on this device` : `Add “${x.title}” to your favourites on this device`}>
      <Heart />
    </button>
  );

  return (
    <div className="mx mx-main">
      <div className="mx-ecol mx-enter mos-pages-res">
        <div>
          <p className="mx-eyebrow">Make truth memorable</p>
          <h1 className="mx-v">Illustrations</h1>
          <p className="mx-lede">Stories, analogies, and examples for your sermons. Each one is short enough to tell, and comes with the point it carries.</p>
        </div>

        <div>
          <div className="mx-nfind">
            <Search />
            <input className="mx-field" type="text" value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by topic, emotion, or keyword…" autoComplete="off" aria-label="Search illustrations" />
          </div>
          <div className="mx-nfilter" role="group" aria-label="Category">
            {categories.map((c) => (
              <button key={c} type="button" className="mx-chip" aria-pressed={category === c} onClick={() => setCategory(c)}>{c} <b>{count(c)}</b></button>
            ))}
            <button type="button" className="mx-chip" aria-pressed={favOnly} onClick={() => setFavOnly(!favOnly)}><Heart /> Favourites on this device <b>{favourites.size}</b></button>
          </div>
        </div>

        <div>
          {rows.length === 0 && !featured ? (
            <div className="mx-nempty">
              <div className="mx-em">{favOnly ? <Heart /> : <Search />}</div>
              <h3>{favOnly && favourites.size === 0 ? "No favourites yet" : "Nothing matches that"}</h3>
              <p>{favOnly ? "Tap the heart on an illustration to keep it here. Favourites are kept on this device only." : "Try a topic, an emotion, or a keyword."}</p>
              <div className="mx-row"><button type="button" className="mx-btn mx-ghost" onClick={clear}>Show every illustration</button></div>
            </div>
          ) : (
            <>
              {featured && (
                <>
                  <div className="mx-nfeat">
                    <button type="button" className="mx-open" onClick={() => setViewId(featured.id)}>
                      <span className="mx-lb">One to try this week · {featured.emotion}</span>
                      <span className="mx-tt">{featured.title}</span>
                      <span className="mx-ex">{featured.text}</span>
                      <span className="mx-ft">
                        <span className="mx-nmeta"><BookOpen /><em>{featured.reference}</em></span>
                        <span className="mx-go">Read it <ArrowRight /></span>
                      </span>
                    </button>
                    {heart(featured)}
                  </div>
                  <h2 className="mx-label mx-shelf-h">The bank</h2>
                </>
              )}
              <div className="mx-sgrid mx-igrid">
                {rows.map((x) => (
                  <div key={x.id} className="mx-icard">
                    <button type="button" className="mx-open" onClick={() => setViewId(x.id)}>
                      <span className="mx-nmeta">{x.category}<em>{x.emotion}</em></span>
                      <span className="mx-tt">{x.title}</span>
                      <span className="mx-ex">{x.text}</span>
                      <span className="mx-ipt">{x.point}</span>
                      <span className="mx-ref">{x.reference}</span>
                    </button>
                    <div className="mx-acts">
                      <button type="button" className="mx-btn mx-sm" onClick={() => use(x)}>Use in sermon</button>
                      <button type="button" className="mx-btn mx-ghost mx-sm" onClick={() => copy(x)}><Copy /> Copy</button>
                      <span className="mx-sp" />
                      {heart(x)}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* The whole illustration, to read before you take it. */}
      <Sheet open={!!viewing} onClose={() => setViewId(null)} label={viewing?.title ?? "Illustration"}
        eyebrow={viewing ? `${viewing.category} · ${viewing.emotion}` : undefined} title={viewing?.title ?? ""}>
        {viewing && (
          <>
            <p className="mx-ibody">{viewing.text}</p>
            <span className="mx-ipt">{viewing.point}</span>
            <p className="mx-iquote">“{viewing.quote}”<cite>{viewing.reference} · KJV</cite></p>
            <div className="mx-tacts">
              <button type="button" className="mx-btn" onClick={() => use(viewing)}>Use in sermon <ArrowRight /></button>
              <button type="button" className="mx-btn mx-ghost" onClick={() => copy(viewing)}>Copy</button>
              <span className="mx-sp" />
              {heart(viewing)}
            </div>
          </>
        )}
      </Sheet>

      <BuildSheet handoff={handoff} eyebrow="Use in sermon" onClose={() => setHandoff(null)} />
    </div>
  );
}
